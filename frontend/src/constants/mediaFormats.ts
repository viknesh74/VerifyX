export const VIDEO_EXTENSIONS = [
  '.mp4',
  '.mov',
  '.avi',
  '.mkv',
  '.webm',
  '.flv',
  '.wmv',
  '.ts',
  '.mts',
  '.m2ts',
  '.mpg',
  '.mpeg',
  '.vob',
  '.3gp',
  '.m4v',
] as const;

export const AUDIO_ONLY_EXTENSIONS = [
  '.wav',
  '.mp3',
  '.m4a',
  '.aac',
  '.ogg',
  '.opus',
  '.flac',
  '.wma',
  '.aiff',
  '.aif',
  '.amr',
  '.mka',
] as const;

export const ALL_AUDIO_EXTENSIONS = [...AUDIO_ONLY_EXTENSIONS, ...VIDEO_EXTENSIONS] as const;

export const VIDEO_ACCEPT = VIDEO_EXTENSIONS.join(',');
export const AUDIO_ACCEPT = ALL_AUDIO_EXTENSIONS.join(',');

export const VIDEO_FORMAT_LABELS = [
  'MP4',
  'MKV',
  'MOV',
  'AVI',
  'WEBM',
  'FLV',
  'WMV',
  'TS/M2TS',
  'MPG/VOB',
  '3GP',
  'M4V',
];

export const AUDIO_FORMAT_LABELS = [
  'WAV',
  'MP3',
  'M4A',
  'OPUS',
  'OGG',
  'FLAC',
  'WMA',
  'AAC',
  'AMR',
  'AIFF',
  'MKA',
  'MP4/MKV/AVI/VLC',
];

export function hasVideoContainerExtension(filename: string): boolean {
  const lower = filename.toLowerCase();
  return VIDEO_EXTENSIONS.some((ext) => lower.endsWith(ext));
}

export function hasAudioOnlyExtension(filename: string): boolean {
  const lower = filename.toLowerCase();
  return AUDIO_ONLY_EXTENSIONS.some((ext) => lower.endsWith(ext));
}
