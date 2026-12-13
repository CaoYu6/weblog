"use client";

import Pagination from "@/components/Pagination";

interface Props {
  currentPage: number;
  totalPages: number;
}

export default function PaginationClient({ currentPage, totalPages }: Props) {
  return <Pagination currentPage={currentPage} totalPages={totalPages} basePath="" />;
}
