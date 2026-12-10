import { Routes } from '@angular/router';
import { CodeLabComponent } from './components/code-lab/code-lab.component';
import { CsCourseComponent } from './components/cs-course/cs-course.component';

export const routes: Routes = [
  {
    path: '',
    component: CodeLabComponent,
    title: 'Lemon Code | Developer Task Laboratory',
  },
  {
    path: 'cs-course',
    component: CsCourseComponent,
    title: 'Lemon Code | Курс CS: Теоретический минимум',
  },
  {
    path: '**',
    redirectTo: '',
  },
];
