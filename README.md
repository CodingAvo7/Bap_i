# Bap-i · 밥이

A kawaii Korean course for adults (and their little ones), set in a Seoul neighbourhood. Learn place by place with Bap-i the kimbap: 편의점 convenience store, 카페 café, 시장 market, 지하철 subway, 찜질방 jjimjilbang, 한옥마을 hanok village and 한강공원 Hangang Park. Collect a stamp at each place, earn a KTX ticket, then explore Busan with Gul-i the seagull for TOPIK I level 2: 부산역, 게스트하우스, 자갈치시장, 감천문화마을, 해운대, 약국 and 광안대교.

- **Course:** Start here (Hangul vowels, consonants, syllable blocks, both number systems), then 7 places × 3 lessons and a graded story per place, covering TOPIK I level 1 in polite 해요 style, with the honorific -(으)세요 early.
- **Reading help:** romanisation above every Korean word and words coloured by their job in the sentence; both can be switched off in settings.
- **Vietnamese links:** optional Hán-Việt readings on Sino-Korean words (학생 = học sinh), switched on in settings.
- **Hangul tab:** 20 letters with the story of their shapes and a sound quiz.
- **Seasonal:** Christmas event (25 Nov – 6 Jan) with a 24-day advent calendar (1–24 Dec) and a snowy Christmas map. Preview any day with `?day=N`, force the event with `?season=xmas`.
- **In the Wild:** photo lessons need `ANTHROPIC_API_KEY` in the Vercel project settings.
- **Reminders:** web push after 2, 4 and 7 quiet days (needs Vercel Blob plus VAPID keys, same setup as Nori’s Town).

Static site: `index.html` + `img/` + `audio/`. Progress is saved in the browser (localStorage key `bapitown`).

## Audio
Until the clips are generated, Korean plays through the device’s own voice. To voice every fixed line with ElevenLabs: add the `ELEVENLABS_API_KEY` repo secret, run `node tools/texts.mjs` if the content changed, then run the **Regenerate audio (ElevenLabs)** workflow with a native Korean voice ID (language code `ko`).

Built on the Xiao Long Bao engine.
