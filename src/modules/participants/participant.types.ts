export interface Participant {
  id: string;
  name: string;
  mobile: string;
  email: string | null;
  category: string;
  conferenceEligible: boolean;
  workshopEligible: boolean;
  presentationTitle: string | null;
  isDeleted: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateParticipantInput {
  name: string;
  mobile: string;
  email?: string | null;
  category: string;
  conferenceEligible: boolean;
  workshopEligible: boolean;
  presentationTitle?: string | null;
}

export interface UpdateParticipantInput {
  name?: string;
  mobile?: string;
  email?: string | null;
  category?: string;
  conferenceEligible?: boolean;
  workshopEligible?: boolean;
  presentationTitle?: string | null;
}
