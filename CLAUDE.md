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

## Every finished video gets a videploy request

Videploy is a separate service that posts videos to YouTube and Instagram. This repository
only writes the request for it, with `tools/videploy.mjs`. Nothing is sent or uploaded.

1. After the covers, write `films/<project>/publish.json`: `title` (100 characters at most),
   `description` (it is the whole caption on Instagram, so it must stand on its own, and
   claim only what the video shows) and `tags` (up to five words, no `#`). Add `thumbnail` with the
   recommended cover's file name if it is not `cover_vertical.png`.
2. Run `node tools/videploy.mjs <project> <run>` in the main checkout (the paths in it are absolute).
   It writes `out/<project>/<run>/videploy.json`: YouTube and Instagram (not TikTok), public, not made for
   kids, with the newest render of that run, and `completedDescription`: the description with the
   hashtags on the line below.
3. Deliver its path with the video. Run it again after a new render or cover.

## Every new video goes on the upload checklist

The upload checklist is `UPLOAD_CHECKLIST.md` in the root of the main checkout. It is gitignored:
never commit it.

1. After writing the videploy request for a new video, add `- [ ] <title>` (the `title` in
   `publish.json`) as the last line of the file.
2. A new run or render of a video already on the list is not a new video: do not add it again.
3. Leave the existing order and ticks as they are.
