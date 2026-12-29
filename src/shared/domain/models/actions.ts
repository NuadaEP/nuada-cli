export interface Action {
  template: string;
  target: string;
  props?: Record<string, unknown>;
  test?: {
    template: string;
    target: string;
    props?: Record<string, unknown>;
  };
}

export type Actions = Action[];
