
export type PublicCertificateType = "CONFERENCE" | "WORKSHOP";

export interface CertificateLookupInput {
  mobile: string;
}

export interface CertificateDownloadInput {
  mobile: string;
  certificateType: PublicCertificateType;
}

export interface EligibleCertificates {
  conference: boolean;
  workshop: boolean;
}

export interface CertificateParticipant {
  id: bigint;
  name: string;
  mobile: string;
  email: string | null;
  category: string;
  conferenceEligible: boolean;
  workshopEligible: boolean;
  presentationTitle: string | null;
}

export interface CertificateLookupResult {
  participantName: string;
  eligibleCertificates: EligibleCertificates;
}
