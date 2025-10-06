<template>
  <transition name="fade">
    <div v-if="show" class="overlay" @click.self="close">
      <div class="modal" :style="{ transform: zoomStyle }">
        <img :src="src" alt="preview" />
        <button class="close" @click="close">✕</button>
      </div>
    </div>
  </transition>
</template>

<script setup>
import { computed } from 'vue'
defineProps({ show: Boolean, src: String })
const emit = defineEmits(['close'])
function close(){ emit('close') }
const zoomStyle = computed(()=> 'translateY(0) scale(1)')
</script>

<style scoped>
.overlay{ position:fixed; inset:0; background:rgba(0,0,0,0.75); display:flex; align-items:center; justify-content:center; z-index:2000 }
.modal{ position:relative; max-width:90vw; max-height:90vh; border-radius:8px; display:flex; align-items:center; justify-content:center; padding:8px }
.modal img{ display:block; max-width:90vw; max-height:90vh; width:auto; height:auto; object-fit:contain; border-radius:6px }
.close{ position:absolute; right:12px; top:12px; background:rgba(255,255,255,0.9); border:none; border-radius:8px; padding:6px 8px; cursor:pointer }
.modal img{ box-shadow: 0 10px 30px rgba(2,6,23,0.6) }
.modal img{ cursor: zoom-out }

.fade-enter-active, .fade-leave-active{ transition: opacity 200ms }
.fade-enter-from, .fade-leave-to{ opacity:0 }
</style>
