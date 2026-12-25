import Phaser from 'phaser';
import type { DistrictId } from '@/config/estate';
import {
  ACTOR_H,
  type ActorLook,
  paintActor,
  WALK_FRAMES,
} from './paint/actor';
import { paintSign } from './paint/kit';
import { type Mood, PAINTS } from './paint/palette';
import { paintFar, paintFront, paintMid, paintSky } from './paint/skyline';
import { SPRITES, type SpriteKey } from './paint/sprites';
import { paintStreet } from './paint/street';
import { type CityState, holds, isUrgent } from './story';
import {
  COUNTER_Y,
  type Hotspot,
  hotspotAt,
  LAYOUT,
  PLAYER,
  VIEW_H,
  VIEW_MIN_W,
  WALK_BOTTOM,
  WALK_TOP,
  WORLD_H,
  WORLD_W,
} from './world';

export interface CityEvents {
  onReady: () => void;
  /** The player walked up to something and wants to interact with it. */
  onArrive: (hotspot: Hotspot) => void;
  /** The hotspot to caption, or none. */
  onFocus: (hotspot: Hotspot | undefined) => void;
  /** Where the caption belongs, in CSS pixels inside the stage. */
  onCaptionMove: (x: number, y: number) => void;
}

export interface CityOptions {
  parent: HTMLElement;
  state: CityState;
  mood: Mood;
  still: boolean;
  events: CityEvents;
}

export interface CityHandle {
  setMood(mood: Mood): void;
  setState(state: CityState, near?: string): void;
  /** Share of the stage left clear above the dialogue, or nothing when it closes. */
  setTalking(clear: number | undefined): void;
  setRunning(running: boolean): void;
  tap(clientX: number, clientY: number): void;
  hover(clientX: number, clientY: number): boolean;
  unhover(): void;
  walk(direction: -1 | 0 | 1): void;
  interact(): void;
  goTo(hotspot: string): void;
  destroy(): void;
}

type Img = Phaser.GameObjects.Image;

const DEPTH = {
  sky: 0,
  far: 1,
  air: 2,
  mid: 3,
  train: 4,
  street: 5,
  sign: 6,
  live: 7,
  actor: 10,
  mark: 600,
  front: 700,
  weather: 800,
  shutter: 900,
};
const SPEED = 165;
const REACH = 44;
const SHUTTERS = 12;
const PRESS_X = 802;

class CityScene extends Phaser.Scene {
  private built = false;
  private mood: Mood = 'night';
  private state!: CityState;
  private still = false;
  private events_!: CityEvents;
  private textureKeys: string[] = [];
  private player!: Img;
  private pos = { x: 180, y: 318 };
  private target: { x: number; y: number; visit?: Hotspot } | undefined;
  private held: -1 | 0 | 1 = 0;
  private stride = 0;
  private talking = false;
  private lift = 0;
  private hovered: Hotspot | undefined;
  private focused: Hotspot | undefined;
  private busy = false;
  private frameTasks: ((time: number, dt: number) => void)[] = [];
  private npcs: { image: Img; id: string; phase: number }[] = [];
  private marks: { image: Img; id: string; y: number }[] = [];

  constructor() {
    super('city');
  }

  init(data: Omit<CityOptions, 'parent'>) {
    this.mood = data.mood;
    this.state = data.state;
    this.still = data.still;
    this.events_ = data.events;
    this.pos.x = LAYOUT[data.state.district].spawn;
  }

  create() {
    this.cameras.main.setRoundPixels(true);
    this.build();
    this.snapCamera();
    this.events_.onReady();
  }

  private paints() {
    return PAINTS[this.mood];
  }

  /** Registers a painted canvas as a texture that is dropped at the next build. */
  private texture(key: string, canvas: () => HTMLCanvasElement) {
    const full = `${this.mood}:${key}`;
    if (!this.textures.exists(full)) {
      this.textures.addCanvas(full, canvas());
      this.textureKeys.push(full);
    }
    return full;
  }

  private sprite(key: SpriteKey, x: number, y: number, depth: number) {
    const image = this.add.image(
      x,
      y,
      this.texture(key, () => SPRITES[key](this.paints())),
    );
    return image.setDepth(depth);
  }

  private actorTexture(name: string, look: ActorLook, frame: number) {
    return this.texture(`${name}:${frame}`, () =>
      paintActor(look, frame, this.paints()),
    );
  }

  private build() {
    const { district } = this.state;
    const paints = this.paints();
    this.children.removeAll(true);
    this.frameTasks = [];
    this.npcs = [];
    this.marks = [];
    for (const key of this.textureKeys) this.textures.remove(key);
    this.textureKeys = [];

    const layer = (
      key: string,
      depth: number,
      factor: number,
      canvas: () => HTMLCanvasElement,
    ) =>
      this.add
        .image(0, 0, this.texture(`${district}:${key}`, canvas))
        .setOrigin(0)
        .setDepth(depth)
        .setScrollFactor(factor, 0.3 + factor * 0.7);
    layer('sky', DEPTH.sky, 0.05, () =>
      paintSky(district, paints),
    ).setScrollFactor(0.05, 0);
    layer('far', DEPTH.far, 0.2, () => paintFar(district, paints));
    layer('mid', DEPTH.mid, 0.45, () => paintMid(district, paints));
    layer('street', DEPTH.street, 1, () => paintStreet(district, paints));
    layer('front', DEPTH.front, 1.2, () =>
      paintFront(district, paints, Math.ceil(WORLD_W * 1.25)),
    ).setScrollFactor(1.2, 1.2);

    this.buildSigns();
    this.buildPeople();
    this.buildLandmarks();
    if (!this.still) this.buildWeather();
    this.built = true;
    this.refreshMarks();
  }

  private buildSigns() {
    const paints = this.paints();
    const settled = holds(this.state, 'source');
    LAYOUT[this.state.district].signs.forEach((sign, i) => {
      const color =
        sign.off && !settled
          ? sign.off[this.mood === 'night' ? 0 : 1]
          : paints[sign.color];
      const image = this.add
        .image(
          sign.x,
          sign.y - 7,
          this.texture(`sign:${i}:${color}`, () =>
            paintSign(sign.text, color, paints, sign),
          ),
        )
        .setOrigin(0.5, 0)
        .setDepth(DEPTH.sign);
      if (sign.flicker && this.mood === 'night' && !this.still) {
        let next = 0;
        this.frameTasks.push((time) => {
          if (time < next) return;
          const dim = image.alpha === 1 && Math.random() < 0.35;
          image.setAlpha(dim ? 0.3 : 1);
          next = time + (dim ? 70 : 120 + Math.random() * 1600);
        });
      }
    });
  }

  private buildPeople() {
    for (const [i, spot] of LAYOUT[this.state.district].hotspots.entries()) {
      const x = spot.x + (spot.actorDx ?? 0);
      if (spot.actor) {
        const image = this.add
          .image(x, COUNTER_Y, this.actorTexture(spot.id, spot.actor, 0))
          .setOrigin(0.5, 1)
          .setDepth(DEPTH.actor + COUNTER_Y);
        this.npcs.push({ image, id: spot.id, phase: i * 370 });
      }
      const y = this.markY(spot);
      const mark = this.sprite('fresh', x, y, DEPTH.mark);
      this.marks.push({ image: mark, id: spot.id, y });
    }
    this.player = this.add
      .image(this.pos.x, this.pos.y, this.actorTexture('player', PLAYER, 0))
      .setOrigin(0.5, 1);
    this.frameTasks.push((time) => {
      if (this.still) return;
      for (const npc of this.npcs) {
        const spot = this.spot(npc.id);
        if (!spot?.actor) continue;
        const frame =
          Math.floor((time + npc.phase) / 620) % 2 ? WALK_FRAMES : 0;
        npc.image.setTexture(this.actorTexture(npc.id, spot.actor, frame));
      }
      const bob = Math.floor(time / 480) % 2;
      for (const mark of this.marks) mark.image.y = mark.y - bob;
    });
  }

  private markY(spot: Hotspot) {
    return spot.actor ? COUNTER_Y - ACTOR_H - 12 : spot.box[1] - 10;
  }

  private spot(id: string) {
    return LAYOUT[this.state.district].hotspots.find((h) => h.id === id);
  }

  /** Marks urgent and unvisited hotspots, and clears the rest. */
  private refreshMarks() {
    for (const { image, id } of this.marks) {
      const urgent = isUrgent(this.state, id);
      const fresh =
        !id.startsWith('to-') && id !== 'spire' && !this.state.met.includes(id);
      image.setVisible(urgent || fresh);
      const key: SpriteKey = urgent ? 'urgent' : 'fresh';
      image.setTexture(this.texture(key, () => SPRITES[key](this.paints())));
    }
  }

  /** Parts of the street that change once a principle is learned. */
  private buildLandmarks() {
    const { district } = this.state;
    if (district === 'lakefront') {
      const running = holds(this.state, 'early');
      const piston = this.sprite('piston', PRESS_X, 230, DEPTH.live).setOrigin(
        0.5,
        0,
      );
      const plates = running
        ? [0, 1, 2, 3].map((i) =>
            this.sprite('plate', 740 + i * 32, 256, DEPTH.live),
          )
        : [this.sprite('plate', PRESS_X, 256, DEPTH.live).setAngle(12)];
      if (!this.still) {
        this.frameTasks.push((time) => {
          const beat = Math.floor(time / 130) % 8;
          if (!running) {
            piston.y = 238 + (beat === 1 || beat === 3 ? 1 : 0);
            return;
          }
          piston.y = [228, 228, 230, 236, 241, 236, 230, 228][beat];
          plates.forEach((plate, i) => {
            const at = ((Math.floor(time / 130) * 4 + i * 32) % 128) + 738;
            plate.setX(at);
          });
        });
      }
    }
    if (district === 'undercity' && holds(this.state, 'constraint')) {
      this.sprite('rail', 336, 250, DEPTH.live).setOrigin(0.5, 0);
    }
    if (this.state.lit) this.buildBeacon();
  }

  private buildBeacon() {
    const { district } = this.state;
    if (district === 'undercity') return;
    const home = district === 'square';
    const beam = this.sprite(
      'beacon',
      home ? 510 : 480,
      0,
      home ? DEPTH.live : DEPTH.air,
    )
      .setOrigin(0.5, 0)
      .setScrollFactor(home ? 1 : 0.3, 1);
    if (home) this.sprite('sockets', 510, 250, DEPTH.live);
    else beam.setDisplaySize(26, 230);
    if (!this.still) {
      this.frameTasks.push((time) =>
        beam.setAlpha([1, 0.85, 0.7, 0.85][Math.floor(time / 480) % 4]),
      );
    }
  }

  private buildWeather() {
    const { district, lit } = this.state;
    const night = this.mood === 'night';
    const below = district === 'undercity';
    if (!below) this.buildTraffic(night);
    if (district === 'railyard') this.buildTrain();
    if (district === 'lakefront') this.buildWater();
    if (night) this.buildSteam();
    const kind: SpriteKey = below ? 'mote' : night ? 'rain' : 'petal';
    if (kind === 'rain' && lit) return;
    const count = { mote: 26, rain: 110, petal: 24 }[kind];
    const fall = { mote: night ? -14 : 6, rain: 430, petal: 20 }[kind];
    const drift = { mote: 5, rain: -95, petal: -26 }[kind];
    for (let i = 0; i < count; i++) {
      const near = i % 3 === 0;
      const bit = this.sprite(
        kind,
        Math.random() * WORLD_W,
        Math.random() * VIEW_H,
        near ? DEPTH.weather : DEPTH.sign,
      )
        .setScrollFactor(0)
        .setAlpha(kind === 'rain' ? (near ? 0.75 : 0.4) : near ? 0.95 : 0.6);
      const pace = (near ? 1.25 : 0.8) * (0.85 + Math.random() * 0.3);
      let sway = Math.random() * 6;
      this.frameTasks.push((_, dt) => {
        sway += dt * 1.6;
        const wide = this.cameras.main.width;
        bit.y += fall * pace * dt;
        bit.x +=
          (drift + (kind === 'rain' ? 0 : Math.sin(sway) * 14)) * pace * dt;
        if (bit.y > VIEW_H + 12)
          bit.setPosition(Math.random() * (wide + 80), -12);
        if (bit.y < -14) bit.setPosition(Math.random() * wide, VIEW_H + 10);
        if (bit.x < -12) bit.x = wide + 10;
      });
    }
  }

  private buildTraffic(night: boolean) {
    const lanes = night ? [46, 78, 104, 128] : [58, 92, 122];
    lanes.forEach((y, i) => {
      const dir = i % 2 ? 1 : -1;
      const pod = this.sprite('pod', Math.random() * WORLD_W, y, DEPTH.air)
        .setScrollFactor(0.25, 0.4)
        .setFlipX(dir < 0)
        .setScale(i % 3 === 0 ? 1 : 0.75);
      const pace = (24 + i * 9) * dir;
      this.frameTasks.push((_, dt) => {
        pod.x += pace * dt;
        if (pod.x > WORLD_W + 40) pod.x = -40;
        if (pod.x < -40) pod.x = WORLD_W + 40;
      });
    });
    const ship = this.sprite('airship', 300, 34, DEPTH.air).setScrollFactor(
      0.12,
      0.2,
    );
    this.frameTasks.push((_, dt) => {
      ship.x += 5 * dt;
      if (ship.x > WORLD_W + 60) ship.x = -60;
    });
  }

  private buildTrain() {
    const train = this.sprite('train', -300, 167, DEPTH.train).setScrollFactor(
      0.45,
      0.615,
    );
    this.frameTasks.push((_, dt) => {
      train.x += 150 * dt;
      if (train.x > WORLD_W + 900) train.x = -300;
    });
  }

  private buildWater() {
    for (let i = 0; i < 26; i++) {
      const glint = this.sprite(
        'glint',
        Math.random() * WORLD_W,
        230 + Math.random() * 48,
        DEPTH.mid,
      ).setScrollFactor(0.6, 0.8);
      let next = 0;
      this.frameTasks.push((time) => {
        if (time < next) return;
        glint.setVisible(!glint.visible);
        if (glint.visible)
          glint.setPosition(Math.random() * WORLD_W, 230 + Math.random() * 48);
        next = time + 260 + Math.random() * 900;
      });
    }
  }

  private buildSteam() {
    for (const [x, y] of LAYOUT[this.state.district].vents) {
      for (let i = 0; i < 4; i++) {
        const puff = this.sprite('puff', x, y, DEPTH.live);
        this.frameTasks.push((time) => {
          const t = (time / 2600 + i / 4) % 1;
          const step = Math.floor(t * 12) / 12;
          puff.setPosition(
            x + Math.sin(step * 5 + i) * 6 + step * 8,
            y - step * 52,
          );
          puff.setScale(0.5 + step).setAlpha(0.42 * (1 - step));
        });
      }
    }
  }

  setMood(mood: Mood) {
    if (mood === this.mood || !this.built) return;
    this.shutter(() => {
      this.mood = mood;
      this.build();
    });
  }

  setState(state: CityState, near?: string) {
    const before = this.state;
    this.state = state;
    if (!this.built) return;
    if (state.district !== before.district) {
      this.target = undefined;
      this.setHover(undefined);
      this.shutter(() => {
        this.pos.x = this.entrance(before.district, near);
        this.pos.y = 318;
        this.build();
        this.snapCamera();
        if (near) this.goTo(near);
      });
    } else if (
      state.tenets.length !== before.tenets.length ||
      state.lit !== before.lit
    ) {
      this.build();
    } else this.refreshMarks();
  }

  /** Arrive by the door that leads back, or a short walk from a chosen place. */
  private entrance(from: DistrictId, near?: string) {
    const spot = near ? this.spot(near) : undefined;
    if (spot) return Phaser.Math.Clamp(spot.x - 120, 40, WORLD_W - 40);
    return this.spot(`to-${from}`)?.x ?? LAYOUT[this.state.district].spawn;
  }

  setTalking(clear: number | undefined) {
    this.talking = clear !== undefined;
    this.held = this.talking ? 0 : this.held;
    this.lift =
      clear === undefined
        ? 0
        : Phaser.Math.Clamp(
            COUNTER_Y + 4 - clear * VIEW_H,
            0,
            WORLD_H - VIEW_H,
          );
  }

  setHeld(direction: -1 | 0 | 1) {
    this.held = this.talking ? 0 : direction;
    if (this.held) this.target = undefined;
  }

  setHover(hotspot: Hotspot | undefined) {
    this.hovered = hotspot;
  }

  tapWorld(x: number, y: number) {
    if (this.talking || this.busy || !this.built) return;
    const spot = hotspotAt(this.state.district, x, y);
    if (spot) this.goTo(spot.id);
    else {
      this.target = {
        x: Phaser.Math.Clamp(x, 16, WORLD_W - 16),
        y: Phaser.Math.Clamp(y, WALK_TOP, WALK_BOTTOM),
      };
    }
  }

  goTo(id: string) {
    const spot = this.spot(id);
    if (!spot || this.talking) return;
    const at = spot.x + (spot.actorDx ?? 0);
    const side = this.pos.x <= at ? -30 : 30;
    const x = spot.actor
      ? at + (at + side > WORLD_W - 16 || at + side < 16 ? -side : side)
      : at;
    this.target = { x, y: spot.actor ? 314 : 308, visit: spot };
  }

  interact() {
    if (this.talking || this.busy) return;
    const spot = this.nearest();
    if (spot) this.goTo(spot.id);
  }

  private nearest() {
    let best: Hotspot | undefined;
    let gap = REACH;
    for (const spot of LAYOUT[this.state.district].hotspots) {
      const d = Math.abs(spot.x + (spot.actorDx ?? 0) - this.pos.x);
      if (d < gap) {
        best = spot;
        gap = d;
      }
    }
    return best;
  }

  /** Closes a row of blinds, swaps the scenery behind them, and opens up again. */
  private shutter(swap: () => void) {
    if (this.still) {
      swap();
      return;
    }
    this.busy = true;
    const wide = this.cameras.main.width;
    const slat = Math.ceil(wide / SHUTTERS);
    const color = this.mood === 'night' ? 0x050510 : 0xffffff;
    const hang = () =>
      Array.from({ length: SHUTTERS }, (_, i) =>
        this.add
          .rectangle(i * slat, 0, slat, VIEW_H, color)
          .setOrigin(0)
          .setScrollFactor(0)
          .setDepth(DEPTH.shutter),
      );
    const steps = 6;
    const sweep = (
      slats: Phaser.GameObjects.Rectangle[],
      open: boolean,
      done: () => void,
    ) => {
      let tick = 0;
      this.time.addEvent({
        delay: 34,
        repeat: steps + SHUTTERS / 2,
        callback: () => {
          tick++;
          slats.forEach((s, i) => {
            const t = Phaser.Math.Clamp((tick - i / 2) / steps, 0, 1);
            s.scaleX = open ? 1 - t : t;
          });
          if (tick > steps + SHUTTERS / 2) done();
        },
      });
    };
    const closing = hang();
    for (const s of closing) s.scaleX = 0;
    sweep(closing, false, () => {
      swap();
      const opening = hang();
      sweep(opening, true, () => {
        for (const s of opening) s.destroy();
        this.busy = false;
      });
    });
  }

  private snapCamera() {
    const cam = this.cameras.main;
    cam.scrollX = this.cameraX();
    cam.scrollY = this.lift;
  }

  private cameraX() {
    const wide = this.cameras.main.width;
    return Phaser.Math.Clamp(
      this.pos.x - wide / 2,
      0,
      Math.max(0, WORLD_W - wide),
    );
  }

  update(time: number, delta: number) {
    if (!this.built) return;
    const dt = Math.min(delta, 60) / 1000;
    this.movePlayer(dt);
    for (const task of this.frameTasks) task(time, dt);
    const cam = this.cameras.main;
    const ease = this.still ? 1 : 1 - 0.002 ** dt;
    cam.scrollX += (this.cameraX() - cam.scrollX) * ease;
    cam.scrollY += (this.lift - cam.scrollY) * ease;
    this.updateCaption();
  }

  private movePlayer(dt: number) {
    let dx = 0;
    if (this.held) {
      dx = this.held * SPEED * dt;
      this.pos.x = Phaser.Math.Clamp(this.pos.x + dx, 16, WORLD_W - 16);
    } else if (this.target && !this.busy) {
      const { x, y, visit } = this.target;
      const gapX = x - this.pos.x;
      const step = SPEED * dt;
      if (Math.abs(gapX) <= step && Math.abs(y - this.pos.y) <= step) {
        this.pos = { x, y };
        this.target = undefined;
        if (visit) {
          this.player.setFlipX(visit.x + (visit.actorDx ?? 0) < x);
          this.events_.onArrive(visit);
        }
      } else {
        dx = Phaser.Math.Clamp(gapX, -step, step);
        this.pos.x += dx;
        this.pos.y += Phaser.Math.Clamp(
          y - this.pos.y,
          -step * 0.5,
          step * 0.5,
        );
        if (dx === 0) dx = 0.01;
      }
    }
    if (dx) {
      this.stride += dt * 11;
      if (Math.abs(dx) > 0.05) this.player.setFlipX(dx < 0);
    } else this.stride = 0;
    const frame = dx ? Math.floor(this.stride) % WALK_FRAMES : 0;
    this.player
      .setTexture(this.actorTexture('player', PLAYER, frame))
      .setPosition(Math.round(this.pos.x), Math.round(this.pos.y))
      .setDepth(DEPTH.actor + this.pos.y);
  }

  private updateCaption() {
    const spot =
      this.talking || this.busy ? undefined : (this.hovered ?? this.nearest());
    if (spot !== this.focused) {
      this.focused = spot;
      this.events_.onFocus(spot);
    }
    if (!spot) return;
    const cam = this.cameras.main;
    const scale = this.game.canvas.clientHeight / VIEW_H;
    this.events_.onCaptionMove(
      this.game.canvas.offsetLeft +
        (spot.x + (spot.actorDx ?? 0) - cam.scrollX) * scale,
      (this.markY(spot) - 8 - cam.scrollY) * scale,
    );
  }
}

/** Starts the game inside `parent` and returns the controls the page needs. */
export function startCity(options: CityOptions): CityHandle {
  const { parent, ...data } = options;
  const viewWidth = () => {
    const { clientWidth: w, clientHeight: h } = parent;
    return Phaser.Math.Clamp(
      Math.round((w / Math.max(h, 1)) * VIEW_H),
      VIEW_MIN_W,
      WORLD_W,
    );
  };
  const scene = new CityScene();
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    width: viewWidth(),
    height: VIEW_H,
    pixelArt: true,
    roundPixels: true,
    banner: false,
    backgroundColor: PAINTS[data.mood].sky[0],
    audio: { noAudio: true },
    input: { keyboard: false, mouse: false, touch: false, gamepad: false },
    scale: { mode: Phaser.Scale.NONE },
  });
  game.scene.add('city', scene, true, data);

  const resize = () => {
    if (!parent.clientHeight) return;
    game.scale.resize(viewWidth(), VIEW_H);
    const { canvas } = game;
    canvas.style.width = `${Math.min(parent.clientWidth, (viewWidth() / VIEW_H) * parent.clientHeight)}px`;
    canvas.style.height = `${parent.clientHeight}px`;
    canvas.style.margin = '0 auto';
    canvas.style.display = 'block';
    canvas.setAttribute('aria-hidden', 'true');
  };
  const observer = new ResizeObserver(resize);
  game.events.once(Phaser.Core.Events.READY, () => {
    resize();
    observer.observe(parent);
  });

  const toWorld = (clientX: number, clientY: number) => {
    const rect = game.canvas.getBoundingClientRect();
    const cam = scene.cameras.main;
    const k = VIEW_H / rect.height;
    return {
      x: (clientX - rect.left) * k + cam.scrollX,
      y: (clientY - rect.top) * k + cam.scrollY,
    };
  };
  const ready = () => Boolean(scene.cameras?.main);
  let state = data.state;

  return {
    setMood: (mood) => scene.setMood(mood),
    setState: (next, near) => {
      state = next;
      scene.setState(next, near);
    },
    setTalking: (clear) => scene.setTalking(clear),
    setRunning: (running) => (running ? game.loop.wake() : game.loop.sleep()),
    tap: (x, y) => {
      if (!ready()) return;
      const at = toWorld(x, y);
      scene.tapWorld(at.x, at.y);
    },
    hover: (x, y) => {
      if (!ready()) return false;
      const at = toWorld(x, y);
      const spot = hotspotAt(state.district, at.x, at.y);
      scene.setHover(spot);
      return spot !== undefined;
    },
    unhover: () => scene.setHover(undefined),
    walk: (direction) => scene.setHeld(direction),
    interact: () => scene.interact(),
    goTo: (id) => scene.goTo(id),
    destroy: () => {
      observer.disconnect();
      game.destroy(true);
    },
  };
}
