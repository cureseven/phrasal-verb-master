import { notFound } from 'next/navigation';

// どのページにも当たらないURLも、ヘッダーとフッタのある404（not-found.tsx）にする
export default function UnknownPage() {
  notFound();
}
