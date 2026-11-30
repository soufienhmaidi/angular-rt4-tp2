export interface Cv {
  id: number;
  name: string;
  firstname: string;
  age: number;
  cin: string | number;
  job: string;
  path?: string;
}
export interface CvResult<T> {
  data: T;
  source: 'api' | 'fallback';
}
