# Prodify

# Research Notes: Why These Features

Date: 2026-10-18

These notes record the external evidence that shaped version 1.1. They explain the "why" behind the specification in `15_Consistency_Review_Recall_Spec.md` so future changes can be argued from the same base.

---

# Findings

## Trackers die early because logging is a chore and data is not actionable

- A food-journaling study found only about 3% of 190,000 app downloads were still in use after one week. Follow-up surveys pointed at engagement failures, not missing features.
- A University of Washington study of former Fitbit users found people quit because tracking felt annoying or useless, or because they did not understand how to turn the data into a change in habits. Some also disliked what the device revealed about them.
- Commentary on habit trackers repeatedly names two problems: displaying missed days as failures, and the logging routine feeling like a chore on tired days. One developer's conclusion was that habit apps have too many features, not too few.

**Design response:** timer and quick log (two fields and a chip), prefilled defaults, weekly target instead of daily streak, and a review page that says what to do next.

## Self-taught developers run in boom-and-bust cycles

- freeCodeCamp forum threads describe intense bursts followed by long gaps. The recurring advice is that large study blocks are the trap: when life gets busy, two-hour blocks vanish while 15 to 30 minute sessions survive.
- Writers on staying motivated as a self-taught developer stress accountability: someone, or something, that checks in.

**Design response:** "A 20-minute session counts as a day" messaging, the `rhythm` suggestion ("fewer marathons, more days"), and the "weeks on target" metric that rewards showing up over intensity.

## Developers value automatic tracking above all

- WakaTime's main appeal is background tracking with no start/stop. The main complaints are price and sending activity data to a third party.

**Design response:** GitHub import that turns public pushes into sessions the user only confirms, with no token and no fabricated durations. CSV/JSON export and a privacy statement in Settings.

## Students want retention, not just logs

- Anki is powerful but reviewers describe a dated, overwhelming interface and fully manual card creation. Notion is loved as a workspace but is not a study tracker. No mainstream tool closes the loop from "I studied X" to "do I still remember X".

**Design response:** one-line takeaways with recall checks at 3, 7 and 30 days. Five seconds to write, thirty seconds to review.

---

# Sources

- Big Think, "Why so many people quit food logging apps in the first week" — https://bigthink.com/ideafeed/why-so-many-people-quit-food-logging-apps-in-the-first-week
- Star Tribune, "Why people quit their Fitbits" (University of Washington study) — https://m.startribune.com/why-people-quit-their-fitbits/393122361/
- BMC Public Health, "Users' experiences of wearable activity trackers: a cross-sectional study" — https://bmcpublichealth.biomedcentral.com/articles/10.1186/s12889-017-4888-1/tables/4
- Cofocus, "Habit tracking: why it fails" — https://cofocusroom.onrender.com/blog/habit-tracking-why-it-fails/en
- freeCodeCamp forum, "How do you stay consistent with learning to code when life gets in the way?" — https://forum.freecodecamp.org/t/how-do-you-stay-consistent-with-learning-to-code-when-life-gets-in-the-way/800349
- freeCodeCamp, "How to be more consistent when learning to code" — https://www.freecodecamp.org/news/how-to-be-more-consistent-when-learning-to-code
- The Outsider Dev, "How to stay motivated as a self-taught developer" — https://theoutsiderdev.substack.com/p/how-to-stay-motivated-as-a-self-taught
- WakaTime alternatives page — https://wakatime.com/alternatives
- SaaSHub, WakaTime comparison — https://www.saashub.com/compare-wakatime-vs-codacy
- Toolradar, WakaTime alternatives — https://toolradar.com/alternatives/wakatime
- MyStudyLife, "The best AI study tools for students in 2026" — https://mystudylife.com/the-best-ai-study-tools-for-students-in-2026-apps-websites-and-resources-by-use-case/
- Retain, "The best free learning apps in 2026" — https://www.retain.cards/blog/top-free-apps-for-learning

Caveat: several of these are blogs or vendor pages rather than peer-reviewed research. The two strongest sources are the food-journaling study and the University of Washington Fitbit study. Validate with your own user interviews as the product grows.
