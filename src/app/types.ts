
type Course = {
  id: number;
  ref: string;
  title: string;
  duration: string;
  level: 'Beginner' | 'Intermediate' | 'Advanced' | 'All Levels';
  rating: number;
  price: number;
  category: 'Development' | 'Design' | 'Marketing' | 'Data & AI' | 'Leadership';
  thumbnail?: string;

  // extended details
  tagline?: string;
  whatYouWillMaster?: string[];
  targetAudience?: string[];
  careerImpact?: string;
  whyThisMatters?: string;
  breakProgram?: string;


  totalClass?: number;
  classRuntime?: string;
  classTiming?: string;
  instructor?: string;

  courseContents?: {
    serial:number,
    content:string,
    description:string,
    active:boolean,
  }[]
};

type User = {
  id: number;
  ref: string;
};

type Paginated<T> = {
  data: T[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
};


type Instructor = {
  name: string;
  role: string;
  experience: string;
  avatar?: string;
};

type Plan = {
  name: string;
  price: string;
  highlight?: boolean;
  features: string[];
  cta: string;
};

interface ApiResponse<T> { data: T }
interface DropdownItem { id: number; name: string; parent_id?: number | string; }

type Mode = 'add' | 'update' | 'view';
type Role = 'student' | 'trainer' | 'admin' | 'accounts' | 'no-access';

type UploadResponse = { url: string; path: string, name:string };
