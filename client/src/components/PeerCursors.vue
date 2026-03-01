<script setup>
// PeerCursors is a renderless/utility component
// The actual cursor rendering is done via Monaco decorations in usePeers composable
// This component exists to display an overlay label list if needed

import { defineProps, computed } from 'vue'
import { getPeerColor } from '../utils/peerColors.js'

const props = defineProps({
  cursors: { type: Array, default: () => [] },
})

const peerLabels = computed(() => {
  return props.cursors.map(cursor => ({
    ...cursor,
    color: getPeerColor(cursor.peerId),
    label: cursor.peerId.slice(0, 4),
  }))
})
</script>

<template>
  <!-- Peer cursor labels are rendered via Monaco decorations (usePeers composable) -->
  <!-- This component is kept for potential future overlay use -->
  <div class="pointer-events-none" v-if="false">
    <div
      v-for="peer in peerLabels"
      :key="peer.peerId"
      class="absolute text-[10px] font-semibold text-white px-1 rounded"
      :style="{ backgroundColor: peer.color }"
    >
      {{ peer.label }}
    </div>
  </div>
</template>
