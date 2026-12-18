export type SiteFormState = {
  values: { name: string; url: string };
  nameError: string | null;
  urlError: string | null;
  error: string | null;
  limitReached: boolean;
  /** Time of the last save, when editing. */
  saved: number;
};

export const emptySiteForm: SiteFormState = {
  values: { name: "", url: "" },
  nameError: null,
  urlError: null,
  error: null,
  limitReached: false,
  saved: 0,
};
