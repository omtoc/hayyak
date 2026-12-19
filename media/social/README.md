# Social videos

Five versions of one 15-second video (1080×1920, 60 fps), with voiceover and music. The voice script is in `voiceover.md`. Each opens with a different hook; the rest is the same app demo and ends on "Join the waitlist".

| File | Hook | Link for its ad |
|---|---|---|
| `hayyak-hook1.mp4` | Going to Liwa this month? Save this. | https://omtoc.github.io/hayyak/?h=1 |
| `hayyak-hook2.mp4` | POV: you drove all the way to Liwa… and ate at the petrol station. | https://omtoc.github.io/hayyak/?h=2 |
| `hayyak-hook3.mp4` | Don't pack food for Liwa. The locals cook it better. | https://omtoc.github.io/hayyak/?h=3 |
| `hayyak-hook4.mp4` | Did you know? Liwa has hundreds of local businesses. Most of them aren't online. | https://omtoc.github.io/hayyak/?h=4 |
| `hayyak-hook5.mp4` | It's midnight in Liwa… and you want karak. | https://omtoc.github.io/hayyak/?h=5 |

The `?h=` number is saved with each sign-up, so you can see which hook brings people in. In Supabase, open the SQL editor and run:

```sql
select source, role, count(*) from public.waitlist group by source, role order by count(*) desc;
```

## Captions

**1.** Going to Liwa this month? Save this. Hayyak shows you the local kitchens, farms and shops, what's open right now, and lets you order on WhatsApp. Join the waitlist, link in bio.

**2.** We've all done it: hours of driving to Liwa, then lunch at the petrol station. Hayyak shows you the local spots nearby and what's open now, and lets you order on WhatsApp. Join the waitlist, link in bio.

**3.** Don't pack food for Liwa. The best kitchens and farms are local, you just need to find them. Hayyak shows you where, and lets you order on WhatsApp. Join the waitlist, link in bio.

**4.** Liwa has hundreds of local businesses, and most of them aren't online. Hayyak puts them on your phone: what's open now, how far it is, and ordering on WhatsApp. Join the waitlist, link in bio.

**5.** Midnight in Liwa and craving karak? Hayyak shows you what's open right now and lets you order on WhatsApp. Join the waitlist, link in bio.

Arabic line for every caption:

> حيّاك يعرّفك على الأماكن المحلية في ليوا، ويوضح لك المفتوح الآن، وتطلب عبر واتساب. انضم لقائمة الانتظار، الرابط في البايو.

Hashtags: `#Liwa #ليوا #AbuDhabi #UAE #MoreebDune #DesertCamping #ليوا_الظفرة`
