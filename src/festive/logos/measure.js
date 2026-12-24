// The drawings on the name are measured on its real letters: 100 units are one letter height (1em), y = 0 is the line the letters stand on,
// the capitals reach -72, and the name ends at 637. The drawings on the mark use its own box of 100 by 100.
export const WIRE = 'M34 -88Q143 -72 253 -88T468 -82Q540 -78 606 -92';
// Places along that wire where something can hang: x, y and the slope there.
export const HANGING = [[72, -83.4, 8], [108, -81, 4], [143, -80, 0], [179, -80.8, -4], [215, -83.6, -8], [291, -92, 0], [327, -93.4, 0], [400, -90, 5], [437, -86, 6], [475, -82, 4], [512, -81.6, -2], [549, -83.6, -8], [585, -88, -12]];
// The middle of the "o" in Property, the letter that most drawings replace.
export const O = [352, -27];
