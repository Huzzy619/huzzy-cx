"use client";

import { useEffect, useState } from "react";

import { PageHeader } from "@/components/page-header";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { tenantPage } from "@/lib/api";

type Evaluation = {
  id: string;
  interaction_id: string;
  rubric_key: string;
  total_score: number;
  status: string;
};

export default function QaStudioPage() {
  const [rows, setRows] = useState<Evaluation[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    tenantPage<Evaluation>("/interactions/quality")
      .then(setRows)
      .catch(() => setError("Could not load quality evaluations."));
  }, []);

  return (
    <main className="space-y-6">
      <PageHeader title="QA studio" description="Scores and rubrics recorded after a call." />
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Rubric</TableHead>
            <TableHead>Score</TableHead>
            <TableHead>Status</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.length === 0 ? (
            <TableRow>
              <TableCell colSpan={3} className="text-muted-foreground">
                No evaluations yet.
              </TableCell>
            </TableRow>
          ) : (
            rows.map((row) => (
              <TableRow key={row.id}>
                <TableCell>{row.rubric_key}</TableCell>
                <TableCell>{row.total_score}</TableCell>
                <TableCell>{row.status}</TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </main>
  );
}
