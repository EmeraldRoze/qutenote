import type { ArchivalPrint } from './LocalMap'

// Ten iconic American places that ship INSIDE the app (Emerald, Dec 18
// night): they show the instant the Archives tab opens and keep rotating
// while the town someone picked is still loading. All Detroit Publishing
// Company glass negatives at the Library of Congress, about 1900, marked
// "No known restrictions on publication". Borders trimmed, 900px webp.
// Not sendable yet: a card needs the print in the database (next FIREFLY).
const LOC = 'Library of Congress, Prints & Photographs Division, Detroit Publishing Company Collection'
const S = (id: string, file: string, title: string, year: number, w: number, h: number): ArchivalPrint => ({
  id: `starter-${file}`, title, year, dateText: String(year), collection: 'Detroit Publishing Company',
  creditLine: `${LOC} (${id})`, previewUrl: `/archives-starter/${file}.webp`, imageUrl: `/archives-starter/${file}.webp`,
  cropBox: null, width: w, height: h,
})

export const STARTER_PRINTS: ArchivalPrint[] = [
  S('2016819223', 'liberty', 'Statue of Liberty, New York', 1905, 900, 726),
  S('2016802678', 'oldfaithful', 'Old Faithful, Yellowstone National Park, Wyoming', 1899, 753, 900),
  S('2016818717', 'chicago', 'Michigan Avenue and Grant Park, Chicago, Illinois', 1910, 861, 665),
  S('2016805948', 'grandcanyon', 'Grand Canyon from the head of Grand View Trail, Arizona', 1906, 900, 691),
  S('2016797090', 'palmbeach', 'In the grounds of the Royal Poinciana, Palm Beach, Florida', 1906, 851, 678),
  S('2016794770', 'brooklyn', 'East River and Brooklyn Bridge, New York', 1900, 866, 632),
  S('2016800858', 'yosemite', 'Yosemite Valley from Artist’s Point, California', 1901, 744, 852),
  S('2016799113', 'capitol', 'Northeast view, U.S. Capitol, Washington, DC', 1900, 875, 684),
  S('2016810421', 'niagara', 'Niagara Falls from Prospect Point, New York', 1905, 649, 900),
  S('2016815645', 'boston', 'The Long Walk, Boston Common, Boston, Massachusetts', 1910, 880, 688),
]
