import { UserProfile } from '../types';

export const DEMO_USERS: UserProfile[] = [
  {
    id: 'demo-1',
    name: 'Азамат Серікұлы',
    photo: 'https://picsum.photos/seed/azamat/200/200',
    zhuzId: 'uly',
    tribeId: 'dulat',
    clanName: 'Жаным',
    region: 'Алматы',
    jetiAta: [
      { level: 1, name: 'Азамат' },
      { level: 2, name: 'Серік' },
      { level: 3, name: 'Мақсат' },
      { level: 4, name: 'Қайрат' },
      { level: 5, name: 'Болат' },
      { level: 6, name: 'Нұрлан' },
      { level: 7, name: 'Ермек' },
      { level: 8, name: 'Жаным' }
    ],
    badges: ['Жеті Ата', 'Шежіреші'],
    verified: true,
  },
  {
    id: 'demo-2',
    name: 'Берік Мақсатұлы',
    photo: 'https://picsum.photos/seed/berik/200/200',
    zhuzId: 'uly',
    tribeId: 'dulat',
    clanName: 'Жаным',
    region: 'Тараз',
    jetiAta: [
      { level: 1, name: 'Берік' },
      { level: 2, name: 'Мақсат' },
      { level: 3, name: 'Қайрат' },
      { level: 4, name: 'Болат' },
      { level: 5, name: 'Нұрлан' },
      { level: 6, name: 'Ермек' },
      { level: 7, name: 'Жаным' },
      { level: 8, name: 'Дулат' }
    ],
    badges: ['Үш Ата'],
    verified: false,
  },
  {
    id: 'demo-3',
    name: 'Арман Нұрланұлы',
    photo: 'https://picsum.photos/seed/arman/200/200',
    zhuzId: 'orta',
    tribeId: 'argyn',
    clanName: 'Қаракесек',
    region: 'Қарағанды',
    jetiAta: [
      { level: 1, name: 'Арман' },
      { level: 2, name: 'Нұрлан' },
      { level: 3, name: 'Ербол' },
      { level: 4, name: 'Талғат' },
      { level: 5, name: 'Мұрат' },
      { level: 6, name: 'Сәкен' },
      { level: 7, name: 'Қаракесек' },
      { level: 8, name: 'Арғын' }
    ],
    badges: ['Жеті Ата'],
    verified: true,
  },
  {
    id: 'demo-4',
    name: 'Данияр Ерболұлы',
    photo: 'https://picsum.photos/seed/daniyar/200/200',
    zhuzId: 'orta',
    tribeId: 'argyn',
    clanName: 'Қаракесек',
    region: 'Астана',
    jetiAta: [
      { level: 1, name: 'Данияр' },
      { level: 2, name: 'Ербол' },
      { level: 3, name: 'Талғат' },
      { level: 4, name: 'Мұрат' },
      { level: 5, name: 'Сәкен' },
      { level: 6, name: 'Қаракесек' },
      { level: 7, name: 'Арғын' },
      { level: 8, name: 'Қодан' }
    ],
    badges: ['Үш Ата'],
    verified: false,
  },
  {
    id: 'demo-5',
    name: 'Ерлан Бақытұлы',
    photo: 'https://picsum.photos/seed/erlan/200/200',
    zhuzId: 'kishi',
    tribeId: 'alimuly',
    clanName: 'Шекті',
    region: 'Ақтөбе',
    jetiAta: [
      { level: 1, name: 'Ерлан' },
      { level: 2, name: 'Бақыт' },
      { level: 3, name: 'Жасұлан' },
      { level: 4, name: 'Қуаныш' },
      { level: 5, name: 'Айдос' },
      { level: 6, name: 'Шекті' },
      { level: 7, name: 'Әлім' },
      { level: 8, name: 'Алшын' }
    ],
    badges: ['Жеті Ата', 'Батыр'],
    verified: true,
  }
];

export function calculateBadges(profile: UserProfile): string[] {
  const badges: string[] = [];
  
  // Check Jeti Ata completion
  const jetiAtaCount = profile.jetiAta?.filter(a => a.name && a.name.trim() !== '').length || 0;
  if (jetiAtaCount >= 7) {
    badges.push('Жеті Ата');
  } else if (jetiAtaCount >= 3) {
    badges.push('Үш Ата');
  }

  // Check relatives count
  const relativesCount = profile.relatives?.length || 0;
  if (relativesCount >= 100) {
    badges.push('100+ Туыс');
  } else if (relativesCount >= 10) {
    badges.push('10+ Туыс');
  } else if (relativesCount > 0) {
    badges.push('Туысқан');
  }

  // Add more logic as needed (e.g. verified, shejireshy)
  if (profile.verified) {
    badges.push('Расталған');
  }

  return badges;
}

export function findTuys(currentUser: UserProfile, allUsers: UserProfile[]): { user: UserProfile, matchLevel: number }[] {
  const matches: { user: UserProfile, matchLevel: number }[] = [];
  
  if (!currentUser.jetiAta || currentUser.jetiAta.length === 0) return matches;

  allUsers.forEach(user => {
    if (user.id === currentUser.id) return;
    
    // Check for common ancestors
    let matchLevel = -1;
    for (let i = 0; i < currentUser.jetiAta.length; i++) {
      const myAncestor = currentUser.jetiAta[i]?.name;
      if (!myAncestor || myAncestor.trim() === '') continue;
      
      const theirIndex = user.jetiAta.findIndex(a => a.name && a.name.toLowerCase() === myAncestor.toLowerCase());
      if (theirIndex !== -1) {
        // Found a common ancestor!
        // The level is the minimum distance to the common ancestor
        matchLevel = Math.min(i, theirIndex);
        break;
      }
    }
    
    if (matchLevel !== -1) {
      matches.push({ user, matchLevel });
    }
  });
  
  // Sort by closest relative (lowest matchLevel)
  return matches.sort((a, b) => a.matchLevel - b.matchLevel);
}
