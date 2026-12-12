# Worker sprites

## Base atlases

`worker-walk-atlas.webp` is a 1536 × 1024 transparent, 3-column × 2-row atlas.
It was created with the built-in ImageGen tool using
the mascot atlas from the private studio repository as the character identity reference.
The generated PNG was converted to WebP with alpha preserved; no poses were
cropped, reconstructed, or drawn over outside ImageGen.

| Cell (zero-based) | Pose                                    |
| ----------------- | --------------------------------------- |
| 0                 | Walking contact A, facing right         |
| 1                 | Walking passing pose, facing right      |
| 2                 | Walking contact B, facing right         |
| 3                 | Neutral standing worker, arms relaxed   |
| 4                 | Thinking/waiting for a missing response |
| 5                 | Fallen worker with X eyes               |

The walking loop is 0 → 1 → 2 → 1, mirrored only for leftward travel.
It runs while the actor travels and stops when it reaches a station or playback
pauses. The worker state is derived from the simulation; animation completion
never advances it.

`worker-reactions.webp` is a WebP conversion of the original approved film atlas.
Only its surprised pose (cell 2) and completed pose (cell 5) are used. The old
pointing/winking pose is deliberately excluded from interactive locomotion.

## Final generation prompt

Use case: identity-preserve. Asset type: production character sprite atlas for an
educational web game. INPUT IMAGE ROLE: exact character identity reference, not a
pose template. Create ONE new 3-column by 2-row transparent sprite atlas of this
SAME white squishy marshmallow character: slightly square rounded head blending
into plump bean body, soft offwhite matte volume, fine dark navy outline, short
puffy arms and short legs. Each cell square, exact uniform 3x2 grid, e.g.
1536x1024 total, identical character scale and feet baseline 86% of each cell
height, complete bodies with 12% safe padding and genuine transparent alpha, no
shadow/background/checkerboard/text. This sheet is animation data, alignment and
normal body language matter more than dramatic posing.

SIX CELLS in exact reading order: TOP LEFT = WALK CONTACT A, facing right in a
modest three-quarter side view, left foot forward touching ground, right foot
back, relaxed arms naturally counter-swinging. TOP MIDDLE = WALK PASSING, same
right-facing orientation and same scale/head position, feet pass beneath body,
arms relaxed low. TOP RIGHT = WALK CONTACT B, same right-facing orientation,
right foot forward and left foot back, arms naturally alternate from pose A.
These three form a simple normal walking loop, not running, no pointing, no
winking, no grin, no lifted heroic knee, both eyes open with calm focused
expression and small closed neutral friendly mouth. BOTTOM LEFT = NEUTRAL
STANDING worker, both eyes open, arms resting beside body, calm closed mouth,
both feet planted, looking slightly right. BOTTOM MIDDLE = UNCERTAIN WAITING
worker, standing upright, both eyes open, small thoughtful eyebrow expression,
one hand lightly at chin, other arm relaxed. BOTTOM RIGHT = COMICALLY DEAD
worker, lying naturally on its side on the same ground baseline, eyes visibly
X X, slack arms and legs, no gore.

Preserve the original character identity and restrained 2.5D drawn style across
every cell. Avoid all of the reference's cocky pointing, 'kachow' wink or
expressive grins: the user's explicit correction is NORMAL WALKING POSTURES.
No props, labels, badges, speech bubbles, tile borders or logos.

## Student variant

`age-2019.webp` is the same walking atlas with a small blue student backpack. The pills shelf uses it.
It is a native 1536 × 1024 WebP with alpha, quality 88. The first input was the original walking atlas
(identity, pose and layout); the second, the original reaction atlas (identity).

### Prompt

```text
Use case: identity-preserve. Production transparent character sprite atlas. Input image 1 is the exact walking atlas identity AND pose/layout reference; input image 2 is supporting identity reference. Create ONE 1536x1024 image, exact uniform 3 columns by 2 rows of 512px square cells. Preserve the SAME white squishy marshmallow character, rounded slightly square head merging into plump bean body, soft offwhite matte volume, fine dark navy outline, short puffy arms and legs. Keep original body proportions and individual poses extremely close. Identical scale and alignment across cells; feet baseline 86% of each cell, 12% safe padding. Real transparent alpha, NO background, ground shadow, checkerboard, text, grid lines, badges or logos.
Six cells in reading order: walk contact A facing right, walk passing facing right, walk contact B facing right, neutral standing arms relaxed, thinking hand at chin, fallen on side with X eyes. First three normal walking with relaxed counter-swing arms, both eyes open, no pointing or winking. Restrained small neutral smile. Accessories must be integrated into the drawing with matching fine outline and soft fill, move and rotate with each pose; carried items behind body and hands visibly gripping, never stickers.
AGE 2019: student wearing a SMALL muted blue backpack, with soft straps over shoulders. Backpack stays on back in all six poses including fallen. No laptop, tie, glasses or hair. Change only this costume, keep identity, poses and scale.
```

The other age and skill variants were retired from the blog; they live in the private Studio repository.
