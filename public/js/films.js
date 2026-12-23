/* What is in the river.
   risen: 0 = still under, 1 = standing clear of the lava. Change that one number as a film gets made and it climbs.
   colour: the way back out of its world is drawn in this.
   A name brings a film up to the front. Without one, it stays a broken edge in the flow.
   at: [left/right, distance], in metres from where you stand. w: how wide it is. */
window.RIVER = {
  // the way back. Where a mark goes when somebody leaves one: the Formspree address. Until there is one here, nobody is offered it (?mark shows it)
  word: '',
  since: '2026-12-22',
  creep: 0.0012, // how far everything unnamed climbs each day, on its own, up to `most`
  hero: { id: 'elouise', name: 'Elouise', kind: 'Film', state: 'In development', risen: 0.9, colour: '#ffffff', line: ['We didn’t know it was the end.', 'We just knew the sky had changed.'] },
  // the second. Its picture is the thing itself, standing in the river: no frame
  next: { id: 'footballer', name: 'The Footballer', at: [-1.8, 24.0], w: 7.9, risen: 0.66 },
  under: [
    { at: [-6.3, 30.0], w: 4.6, risen: 0.70, most: 0.95 },
    { at: [8.0, 47.0], w: 6.0, risen: 0.74, most: 0.95 },
    { at: [11.6, 63.0], w: 7.5, risen: 0.66, most: 0.95 }
  ]
};
