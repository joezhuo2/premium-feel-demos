const MEDIA = {
  root: [.5, .3135], tip: [.492, .0777],
  pics: {
    threads: [1560, 1056, '(max-width: 720px) 100vw, 780px', 1100], ask: [1320, 602, '(max-width: 720px) 100vw, 660px', 1000], allow: [1320, 304, '(max-width: 720px) 100vw, 660px', 1000], deny: [1320, 304, '(max-width: 720px) 100vw, 660px', 1000],
    preview: [3840, 2398, '', 1600], pr: [3840, 2398, '', 1600], prdiff: [3840, 2398, '', 1600], prauto: [3840, 2398, '', 1600], hand: [2560, 1976, '(max-width: 900px) 100vw, (max-width: 1600px) 56vw, 1280px', 1200], remote: [3110, 1870, '(max-width: 720px) 100vw, 700px', 1200], end: [3840, 2398, '', 1600],
    stats: [3840, 2398, '', 1600], dev: [3840, 2398, '', 1600], prov: [3840, 2398, '', 1600], keys: [3840, 2398, '', 1600], computer: [3840, 2398, '', 1600], voice: [3840, 2398, '', 1600], 
  },
  hot: { deny: [604 / 1320, 302 / 602, 203 / 1320, 56 / 602], allow: [1046 / 1320, 302 / 602, 202 / 1320, 56 / 602] },
  spots: [
    { key: 'auth', title: 'Review the auth middleware', x: .582, y: .222, w: 734, h: 586 },
    { key: 'rate', title: 'Add rate limiting to the API', x: .496, y: .124, w: 674, h: 410 },
    { key: 'keys', title: 'Add keyboard shortcuts to the editor', x: .506, y: .2, w: 768, h: 410 },
    { key: 'coord', title: 'Coordinator: orbit-api', x: .506, y: .352, w: 818, h: 290 },
    { key: 'conf', title: 'Refactor the config loader', x: .59, y: .628, w: 820, h: 290 },
    { key: 'cold', title: 'Profile the cold start', x: .735, y: .625, w: 876, h: 410 },
  ],
  more: [
    ['prov', 'Providers and local models', 'Settings, Providers: Codex, opencode, Kiro, Copilot, Gemini, Qwen, Antigravity, Grok and local models'],
    ['stats', 'Usage history', 'Usage history: 30 days of tokens by model'],
    ['dev', 'SSH, WSL and phones', 'Devices: this computer, a devbox over SSH, a phone and an emulator'],
    ['keys', 'Hotkeys for everything', 'Settings, Hotkeys: allow, deny, stop and more, each with its key'],
    ['voice', 'Voice', 'Settings, Voice: microphone, reading voice and speed', 1],
    ['computer', 'Computer use', 'Settings, Computer use: one switch, off until you turn it on', 1],
  ],
};
