export type DogNote = {
  id: string;
  dogId: string;
  date: Date;
  title: string;
  text: string;
  createdAt: Date;
  updatedAt: Date;
};

export type CreateDogNoteData = {
  date?: string;
  title: string;
  text: string;
};

export type UpdateDogNoteData = {
  date?: string;
  title?: string;
  text?: string;
};
