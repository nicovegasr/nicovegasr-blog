// Who writes the site: shared by the social links and the structured data, so both name the same profiles.
export const AUTHOR = {
  name: 'Nicolás Vegas Rodríguez',
  givenName: 'Nicolás',
  familyName: 'Vegas Rodríguez',
  // The ways people search for him: Google matches the brand queries against these.
  alternateNames: ['Nicolás Vegas', 'Nico Vegas', 'Nicolas Vegas Rodriguez', 'nicovegasr'],
  jobTitle: 'Software engineer',
  email: 'nicovegasr@gmail.com',
  portraitPath: '/nicolas-vegas.webp',
  profiles: {
    linkedin: 'https://www.linkedin.com/in/nicolas-vegas-rodriguez-07a4a5208/',
    github: 'https://github.com/nicovegasr',
    medium: 'https://medium.com/@nicovegasr',
  },
} as const;
