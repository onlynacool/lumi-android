import { registerPlugin } from '@capacitor/core';
import type { LumiAudioPlugin } from './types/audio';

/**
 * Android-only Lumi audio bridge.
 * The React application talks to this interface; Capacitor forwards every call
 * to LumiAudioPlugin.kt registered as "LumiAudio".
 */
export const LumiAudio = registerPlugin<LumiAudioPlugin>('LumiAudio');
