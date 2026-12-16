import os
from pathlib import Path
from gtts import gTTS

RAW_AUDIO_DIR = Path("scripts/raw/tts")
RAW_AUDIO_DIR.mkdir(parents=True, exist_ok=True)

SUBTITLES_DIR = Path("media/sintel-afterhours/subtitles")
SUBTITLES_DIR.mkdir(parents=True, exist_ok=True)

# 6 timed segments across the 52.2s Sintel HD film
SEGMENTS = [
    {
        "start": 1.0,
        "end": 8.0,
        "en": "Welcome to AfterHours Cinema. Across the frozen wasteland, a lone traveler searches for a lost companion.",
        "es": "Bienvenido a AfterHours Cinema. A través del páramo helado, una viajera solitaria busca a su compañero perdido.",
        "fr": "Bienvenue sur AfterHours Cinéma. À travers les terres glacées, une voyageuse solitaire cherche son compagnon perdu.",
        "hi": "आफ्टरआवर्स सिनेमा में आपका स्वागत है। बर्फीले रेगिस्तान में, एक अकेली यात्री अपने खोए साथी को ढूँढ रही है।",
    },
    {
        "start": 9.5,
        "end": 17.5,
        "en": "Every shadow hides a memory, and every step carries the weight of a forgotten promise.",
        "es": "Cada sombra esconde un recuerdo, y cada paso lleva el peso de una promesa olvidada.",
        "fr": "Chaque ombre cache un souvenir, et chaque pas porte le poids d'une promesse oubliée.",
        "hi": "हर परछाई में एक याद छिपी है, और हर कदम पर एक भूले हुए वादे का बोझ है।",
    },
    {
        "start": 19.0,
        "end": 27.5,
        "en": "Beyond the ancient citadel gates, the sky fractures with stormlight and distant wings.",
        "es": "Más allá de las antiguas puertas de la ciudadela, el cielo se quiebra con luz de tormenta y alas lejanas.",
        "fr": "Au-delà des portes de l'ancienne citadelle, le ciel se brise sous les éclairs et des ailes lointaines.",
        "hi": "प्राचीन किले के द्वारों के पार, आसमान तूफानी रोशनी और दूर के पंखों से गूंज उठता है।",
    },
    {
        "start": 29.0,
        "end": 37.5,
        "en": "When fire meets steel, courage is the only shelter left against the night.",
        "es": "Cuando el fuego encuentra al acero, el valor es el único refugio que queda contra la noche.",
        "fr": "Quand le feu rencontre l'acier, le courage reste le seul abri face à la nuit.",
        "hi": "जब आग और फौलाद टकराते हैं, तो रात के खिलाफ सिर्फ साहस ही एकमात्र सहारा बचता है।",
    },
    {
        "start": 39.0,
        "end": 46.5,
        "en": "Listen closely: switch audio tracks or scrub the timeline to preview every frame in real time.",
        "es": "Escucha con atención: cambia las pistas de audio o desliza la línea de tiempo para ver cada cuadro.",
        "fr": "Écoutez bien : changez la piste audio ou parcourez la barre temporelle pour voir chaque image.",
        "hi": "ध्यान से सुनें: आप ऑडियो भाषा बदल सकते हैं या टाइमलाइन पर हर फ्रेम की झलक देख सकते हैं।",
    },
    {
        "start": 47.0,
        "end": 51.8,
        "en": "AfterHours Original Presentation. Streaming in Adaptive Bitrate HLS.",
        "es": "Presentación Original de AfterHours. Transmitido en HLS de tasa de bits adaptable.",
        "fr": "Présentation Originale AfterHours. Diffusé en HLS à débit adaptatif.",
        "hi": "आफ्टरआवर्स ओरिजिनल प्रस्तुति। एडाप्टिव बिटरेट एचएलएस में स्ट्रीमिंग।",
    },
]

LANGUAGES = ["en", "es", "fr", "hi"]


def format_vtt_time(seconds: float) -> str:
    hrs = int(seconds // 3600)
    mins = int((seconds % 3600) // 60)
    secs = seconds % 60
    return f"{hrs:02d}:{mins:02d}:{secs:06.3f}"


def main() -> None:
    for lang in LANGUAGES:
        # Write WebVTT subtitle file
        vtt_lines = ["WEBVTT", ""]
        for idx, seg in enumerate(SEGMENTS, start=1):
            start_str = format_vtt_time(seg["start"])
            end_str = format_vtt_time(seg["end"])
            vtt_lines.append(f"{idx}")
            vtt_lines.append(f"{start_str} --> {end_str}")
            vtt_lines.append(seg[lang])
            vtt_lines.append("")

            # Generate spoken TTS MP3 clip per cue
            out_mp3 = RAW_AUDIO_DIR / f"{lang}_{idx}.mp3"
            if not out_mp3.exists():
                tts = gTTS(text=seg[lang], lang=lang, slow=False)
                tts.save(str(out_mp3))

        vtt_path = SUBTITLES_DIR / f"{lang}.vtt"
        vtt_path.write_text("\n".join(vtt_lines), encoding="utf-8")
        print(f"Generated {vtt_path}")


if __name__ == "__main__":
    main()
