/** Copy for the passivation tank cell concept. Everything here describes the 3D model, not a commissioned plant. */
export const tankCell = {
  path: "/projects/passivation-tank-cell/",
  model: "/projects/passivation-tank-cell/cell.json",
  poster: "/projects/passivation-tank-cell/poster.webp",
  title: "Passivation Tank Cell",
  category: "Robot cell / Process layout / 3D motion study",
  summary:
    "A concept for a robotic passivation cell: one six-axis robot serves a ring of ten dip tanks and tilts a perforated drum in the bath, so solution can move through the load.",
  alt: "3D model of a yellow six-axis robot on a pedestal, dipping a perforated steel drum into one of ten tanks arranged around it inside a mesh fence.",
  parts: [
    {
      title: "Ten tanks on one ring",
      detail: "Every tank sits the same distance from the robot, so the dip motion is the same at each one and only the base axis changes.",
    },
    {
      title: "Tilt and rotate in the bath",
      detail: "The drum tilts 15° each way and rotates while submerged, so solution moves through the load instead of only around it.",
    },
    {
      title: "Drum slide through the guarding",
      detail: "Drums enter and leave on a slide through a guard tunnel, so loading is planned from outside the fence.",
    },
    {
      title: "Guarding and spill control in the layout",
      detail: "Mesh fence, interlocked gate, light curtain, scanner, reset station and a spill kerb are part of the model from the start.",
    },
  ],
} as const;
