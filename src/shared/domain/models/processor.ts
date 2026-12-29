export interface Processor<T = Record<string, unknown>> {
  success: boolean;
  data: {
    message: string;
    data?: T;
  };
}

export function ok<T>(message: string, data?: T): Processor<T> {
  return {
    success: true,
    data: data === undefined ? { message } : { message, data },
  };
}

export function fail<T = never>(message: string): Processor<T> {
  return {
    success: false,
    data: { message },
  };
}
