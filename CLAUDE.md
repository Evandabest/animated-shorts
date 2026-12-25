# Animated shorts

## Every finished video gets a cover

A video is not delivered until it has a cover. This is part of the normal process, without being
asked, for any of the `skills/master-animated-shorts*` workflows.

1. After the final render passes its checks, follow `.claude/skills/thumbnail/SKILL.md`: a posed shot
   in `films/<project>/thumb*.ts`, rendered with `tools/render_thumb.sh`.
2. Make two or three covers from different ideas, look at their small previews side by side, and
   recommend one. Vertical (1080x1920) only, unless the video is landscape or over three minutes.
3. Deliver them with the video: the files in `out/<project>/<run>/thumbnail/`, the recommended one
   named first, and the title text of each.

A new render version does not need new covers unless what they show or claim has changed.
