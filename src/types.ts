export type Language = 'kaz' | 'rus' | 'eng';

export interface SubClan {
  id?: string;
  name_kaz: string;
  name_rus: string;
  subclans?: SubClan[];
}

export interface Clan {
  id: string;
  name_kaz: string;
  name_rus: string;
  uran?: string;
  tamga?: string; // SVG or description
  population?: number;
  famous?: string[];
  clans?: SubClan[] | string[];
  subtribes?: SubClan[] | string[];
  description_kaz?: string;
  description_rus?: string;
}

export interface Tribe extends Clan {}

export interface Zhuz {
  id: 'uly' | 'orta' | 'kishi' | 'special';
  name_kaz: string;
  name_rus: string;
  color: string;
  region: string;
  tribes: Tribe[];
}

export interface ShejireData {
  id?: string;
  userId?: string;
  userName?: string;
  zhuzId: string;
  tribeId: string;
  clanName: string;
  ancestors: string[]; // 7 names
  children?: string[]; // user's children
  photo?: string;
  verified?: boolean;
  createdAt?: number;
}

export interface JetiAta {
  level: number;
  name: string;
}

export interface UserProfile {
  id: string;
  name: string;
  photo?: string;
  zhuzId: string;
  tribeId: string;
  clanName: string;
  region: string;
  jetiAta: JetiAta[];
  badges: string[];
  verified: boolean;
  relatives?: string[];
  following?: string[];
  followers?: string[];
  followingClans?: string[];
}

export interface Notification {
  id: string;
  userId: string;
  fromId: string;
  fromName: string;
  type: 'reaction' | 'comment' | 'system';
  postId?: string;
  content?: string;
  read: boolean;
  createdAt: number;
}

export interface Post {
  id: string;
  authorId: string;
  type: 'shejire' | 'history' | 'batyr' | 'suraq' | 'tamasha' | 'maqal';
  content: string;
  reactions: { 
    rahmet: number; 
    maktanysh: number; 
    suraq: number; 
    tuys: number;
    derekter: number;
  };
  createdAt: string;
  ancestor?: { name: string; level: number };
}

export interface Connection {
  id: string;
  userA: string;
  userB: string;
  type: 'tuys' | 'zamandas' | 'tanys';
  confirmed: boolean;
}

export interface Message {
  id: string;
  conversationId: string;
  senderId: string;
  senderName: string;
  senderPhoto?: string;
  text: string;
  read: boolean;
  createdAt: number;
}

export interface Conversation {
  id: string;
  participants: string[];
  participantNames: Record<string, string>;
  participantPhotos: Record<string, string>;
  lastMessage: string;
  lastMessageTime: number;
  lastMessageSenderId: string;
  unreadCount: Record<string, number>;
}

export interface Story {
  id: string;
  userId: string;
  userName: string;
  userPhoto: string;
  userClan?: string;
  type: 'text' | 'image' | 'quote';
  content: string;
  imageUrl?: string;
  backgroundColor?: string;
  createdAt: number;
  expiresAt: number;
  viewedBy?: string[];
}

export interface CulturalEvent {
  id: string;
  title: string;
  titleKaz: string;
  description: string;
  descriptionKaz: string;
  date: number;
  endDate?: number;
  type: 'holiday' | 'gathering' | 'memorial' | 'cultural';
  location?: string;
  imageUrl?: string;
  createdBy?: string;
  attendees?: string[];
}

export interface Bookmark {
  id: string;
  userId: string;
  postId: string;
  createdAt: number;
}
