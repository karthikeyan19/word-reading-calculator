#!/usr/bin/env python3
"""Create one shared daily reading challenge for WordsMeter."""
import json
import os
import random
import urllib.request
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / "public"
TZ = ZoneInfo("Asia/Kolkata")

LIBRARY = [
    ("The Hidden Life of Trees", "Forests are more than collections of individual trees. Beneath the soil, roots and fungi form networks that help trees exchange nutrients and respond to changes in their environment. A healthy forest is a community in which many living things depend on one another. Scientists studying these relationships have found that cooperation can be just as important as competition. Understanding a forest therefore means looking beyond the visible trunks and leaves to the connections that make the ecosystem resilient.", 2),
    ("Why Cities Need Quiet Spaces", "Modern cities are filled with movement, conversation, construction and traffic. Although this activity can make urban life exciting, constant noise can also make it difficult to concentrate and rest. Parks, libraries and peaceful walking paths offer valuable breaks from the rush. These spaces do more than improve the appearance of a neighbourhood. They give people opportunities to think, recover their attention and connect with others. A well-designed city makes room for both energy and silence.", 1),
    ("The Science of Better Habits", "A habit becomes easier when the action is small enough to repeat and connected to a familiar moment in the day. Instead of depending entirely on motivation, people can design an environment that makes the desired behaviour convenient. A book placed beside a favourite chair may encourage reading, while running shoes near the door can make exercise easier to begin. Repetition gradually reduces the effort required to start. Progress often comes not from dramatic changes, but from ordinary actions performed consistently.", 3),
    ("How Navigation Changed", "For centuries, sailors used the position of the sun, stars and familiar coastlines to estimate where they were. These methods required patience, observation and considerable skill. The invention of more accurate clocks helped navigators calculate longitude, while later technologies introduced radio signals and satellite positioning. Modern navigation can identify a location within seconds, yet the underlying challenge remains similar: combining observations to build a reliable picture of the world. Technology has changed the tools, but not the human desire to find a way forward.", 4),
    ("Designing for a Changing Climate", "Preparing communities for a changing climate involves more than building stronger walls or improving drainage. It requires understanding how people, infrastructure and natural systems interact. Cities can reduce heat by planting trees, protecting wetlands and choosing materials that reflect sunlight. Coastal communities may restore mangroves that soften the force of waves while providing habitats for wildlife. These approaches can offer several benefits at once. Effective adaptation is often achieved by working with natural processes rather than attempting to control every part of the environment.", 5),
]

def fallback(date_text, difficulty):
    index = (datetime.strptime(date_text, "%Y-%m-%d").date().toordinal()) % len(LIBRARY)
    title, passage, _ = LIBRARY[index]
    return {"date": date_text, "title": title, "difficulty": difficulty, "passage": passage, "wordCount": len(passage.split()), "source": "curated"}

def generate(date_text, difficulty):
    key = os.environ.get("OPENAI_API_KEY")
    if not key:
        print("OPENAI_API_KEY is not configured; using curated passage.")
        return fallback(date_text, difficulty)
    prompt = (
        "Write an original, factual, engaging reading-practice passage in English for a general audience. "
        f"Difficulty level {difficulty} on a scale of 1 (easy) to 5 (advanced). "
        "Aim for 130-180 words. Avoid unsafe advice, fabricated statistics, copyrighted text, and questions. "
        "Return only valid JSON with string fields title and passage."
    )
    payload = {"model": "gpt-4.1-mini", "messages": [
        {"role": "system", "content": "You create original educational reading passages. Return valid JSON only."},
        {"role": "user", "content": prompt}
    ], "response_format": {"type": "json_object"}, "temperature": 0.9}
    request = urllib.request.Request(
        "https://api.openai.com/v1/chat/completions",
        data=json.dumps(payload).encode(),
        headers={"Authorization": f"Bearer {key}", "Content-Type": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(request, timeout=90) as response:
        result = json.loads(response.read().decode())
    content = json.loads(result["choices"][0]["message"]["content"])
    passage = " ".join(content["passage"].split())
    if len(passage.split()) < 80 or len(passage.split()) > 240:
        raise ValueError("Generated passage word count is outside the accepted range")
    return {"date": date_text, "title": content["title"].strip(), "difficulty": difficulty,
            "passage": passage, "wordCount": len(passage.split()), "source": "ai"}

def main():
    today = datetime.now(TZ).date().isoformat()
    difficulty = random.SystemRandom().randint(1, 5)
    challenge = generate(today, difficulty)
    PUBLIC.mkdir(exist_ok=True)
    (PUBLIC / "daily-challenge.json").write_text(json.dumps(challenge, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    archive = PUBLIC / "challenges"
    archive.mkdir(exist_ok=True)
    (archive / f"{today}.json").write_text(json.dumps(challenge, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Published {today}: {challenge['title']} (difficulty {difficulty}, {challenge['wordCount']} words)")

if __name__ == "__main__":
    main()
