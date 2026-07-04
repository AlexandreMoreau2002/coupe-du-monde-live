export interface MockTeam {
  id: number
  name: string
  logo: string
}

function flag(iso2: string): string {
  return `https://flagcdn.com/w80/${iso2}.png`
}

// Round of 32 pairing order: team[0] vs team[1], team[2] vs team[3], etc.
export const MOCK_TEAMS: MockTeam[] = [
  { id: 1, name: 'France', logo: flag('fr') },
  { id: 2, name: 'Pologne', logo: flag('pl') },
  { id: 3, name: 'Argentine', logo: flag('ar') },
  { id: 4, name: 'Australie', logo: flag('au') },
  { id: 5, name: 'Japon', logo: flag('jp') },
  { id: 6, name: 'Croatie', logo: flag('hr') },
  { id: 7, name: 'Brésil', logo: flag('br') },
  { id: 8, name: 'Corée du Sud', logo: flag('kr') },
  { id: 9, name: 'Angleterre', logo: flag('gb-eng') },
  { id: 10, name: 'Sénégal', logo: flag('sn') },
  { id: 11, name: 'Espagne', logo: flag('es') },
  { id: 12, name: 'Maroc', logo: flag('ma') },
  { id: 13, name: 'Portugal', logo: flag('pt') },
  { id: 14, name: 'Suisse', logo: flag('ch') },
  { id: 15, name: 'Pays-Bas', logo: flag('nl') },
  { id: 16, name: 'États-Unis', logo: flag('us') },
  { id: 17, name: 'Allemagne', logo: flag('de') },
  { id: 18, name: 'Mexique', logo: flag('mx') },
  { id: 19, name: 'Belgique', logo: flag('be') },
  { id: 20, name: 'Canada', logo: flag('ca') },
  { id: 21, name: 'Italie', logo: flag('it') },
  { id: 22, name: 'Danemark', logo: flag('dk') },
  { id: 23, name: 'Uruguay', logo: flag('uy') },
  { id: 24, name: 'Ghana', logo: flag('gh') },
  { id: 25, name: 'Colombie', logo: flag('co') },
  { id: 26, name: 'Équateur', logo: flag('ec') },
  { id: 27, name: 'Pays de Galles', logo: flag('gb-wls') },
  { id: 28, name: 'Iran', logo: flag('ir') },
  { id: 29, name: 'Cameroun', logo: flag('cm') },
  { id: 30, name: 'Serbie', logo: flag('rs') },
  { id: 31, name: 'Tunisie', logo: flag('tn') },
  { id: 32, name: 'Costa Rica', logo: flag('cr') },
]
