<script setup lang="ts">
import { ref, watch } from 'vue';
import replay from '../lib/home-replay-frames.json';

defineOptions({ options: { styleIsolation: 'shared', virtualHost: true } });

const props = defineProps<{ active: boolean }>();
const assetPath = '/static/mp-weixin/home-replay';
const { tileSize, overlap, atlasColumns, atlasRows } = replay;
const tileColumns = Math.ceil(replay.width / tileSize);
const tileSpan = tileSize + overlap * 2;
const spriteStride = tileSpan + 2;
const percent = (pixels: number, span: number) => `${pixels * 100 / span}%`;
const sprites = ref(replay.tileAtlases.map(() => -1));
const tiles = replay.tileAtlases.flatMap((atlas, index) => atlas < 0 ? [] : [{
  index,
  atlas,
  src: `${assetPath}/reversi-tiles-${atlas}.png`,
  style: {
    left: percent(index % tileColumns * tileSize - overlap, replay.width),
    top: percent(Math.floor(index / tileColumns) * tileSize - overlap, replay.height),
    width: percent(tileSpan, replay.width),
    height: percent(tileSpan, replay.height),
  },
}]);

function atlasStyle(atlas: number, sprite: number) {
  const slot = Math.max(0, sprite);
  return {
    left: percent(-(slot % atlasColumns * spriteStride + 1), tileSpan),
    top: percent(-(Math.floor(slot / atlasColumns) * spriteStride + 1), tileSpan),
    width: percent(atlasColumns * spriteStride, tileSpan),
    height: percent(atlasRows[atlas] * spriteStride, tileSpan),
  };
}

watch(() => props.active, (active, _, onCleanup) => {
  if (!active) return;
  let frameIndex = 0;
  let timer: ReturnType<typeof setTimeout>;
  onCleanup(() => clearTimeout(timer));

  function restart() {
    sprites.value.fill(-1);
    frameIndex = 0;
    timer = setTimeout(advance, replay.openingDuration);
  }

  function advance() {
    const frame = replay.frames[frameIndex++];
    if (!frame) {
      restart();
      return;
    }
    for (let offset = 1; offset < frame.length; offset += 2) {
      sprites.value[frame[offset]] = frame[offset + 1];
    }
    timer = setTimeout(advance, frame[0]);
  }

  restart();
}, { immediate: true });
</script>

<template>
  <view class="table-scene">
    <image class="image" :src="`${assetPath}/reversi-replay-opening.png`" mode="scaleToFill" aria-label="木框棋盘上，黑白双方交替落子与翻子" />
    <view v-for="tile in tiles" :key="tile.index" v-show="sprites[tile.index] >= 0" class="home-replay-tile" :style="tile.style" aria-hidden="true">
      <image class="home-replay-atlas" :src="tile.src" :style="atlasStyle(tile.atlas, sprites[tile.index])" mode="scaleToFill" />
    </view>
  </view>
</template>

<style scoped>
.home-replay-tile {
  position: absolute;
  overflow: hidden;
  pointer-events: none;
}

.home-replay-atlas {
  display: block;
  position: absolute;
}
</style>
