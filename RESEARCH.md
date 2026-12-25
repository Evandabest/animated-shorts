# Research: covers and hooks for short videos

Gathered in December 2026 from web pages read through search and fetch tools. Most of it is vendor
and creator blogs; no controlled study of covers or spoken hooks was found. Each finding says how
much it rests on.

## Covers and thumbnails

### From the platform

- YouTube's [thumbnail tips](https://support.google.com/youtube/answer/12340300): keep the design
  simple, use readable type and the rule of thirds, and pick expressions that suit the audience.
- [Custom thumbnail specs](https://support.google.com/youtube/answer/72431): 3840x2160 recommended
  for videos and 2160x3840 for Shorts, JPG or PNG. A vertical video with a 16:9 thumbnail shows an
  automatic 4:5 image on home, explore and subscriptions.
- [Test & compare](https://support.google.com/youtube/answer/13861714) takes up to three variants,
  decides on watch time share, and does not cover Shorts.
- Videos up to three minutes that are square or taller count as Shorts.

### From studies (correlational, long-form video only)

- [vidIQ, 500 breakout videos](https://vidiq.com/research/youtube-thumbnail-study/) (June 2026): a
  face in 69%, 80% of the top 50; exaggerated expressions in about 5%. No comparison group.
- 1of10, over 300,000 videos, [as reported by Search Engine Land](https://searchengineland.com/youtube-creative-which-best-practices-hold-up-503722):
  faces about as common in top videos as in the rest, and fewer views with text on the thumbnail.
  The original report was not read.

### Opinion, widely repeated

- Open a curiosity gap that the video really answers. The idea traces to Loewenstein's 1994
  information-gap theory, which is not evidence about click-through.
- Fixed colour meanings have no source behind them.

### What worked in practice (our judgement, not measured)

- Show the everyday object, so a stranger knows the subject. A part from inside it goes in a
  magnifier circle.
- Ask a question in the title, with the surprising word very large.
- Compose a shot for the cover instead of cropping a frame of the film.
- Compare two or three different ideas at phone size.

## Spoken hooks and retention

- No official guidance on retention in the first seconds was found. Figures such as "keep 80% past
  three seconds" come from blogs that give no method.
- Common craft advice: no greeting or preamble, open a loop the rest of the video closes, keep the
  setup short.
- The `hookscore.py` script (MIT, Jake Schincariol) reports, in its own
  notes, that it separates real hooks from deliberately bad ones (AUC 0.83 on 74 hooks) but hardly
  separates one creator's hits from their misses (AUC 0.56).
- The most useful evidence is a channel's own retention graph and "viewed vs swiped away" in
  YouTube Studio, compared between videos of similar length.
