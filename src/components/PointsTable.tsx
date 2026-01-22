import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { formatNRR, getNRRColorClass } from '@/lib/nrr';
import type { TeamStanding } from '@/types/tournament';

interface PointsTableProps {
  standings: TeamStanding[];
  loading?: boolean;
  showGroup?: boolean;
}

export function PointsTable({ standings, loading, showGroup }: PointsTableProps) {
  // Group standings by group if needed
  const groupedStandings = showGroup 
    ? standings.reduce((acc, s) => {
        const group = s.group_name || 'Ungrouped';
        if (!acc[group]) acc[group] = [];
        acc[group].push(s);
        return acc;
      }, {} as Record<string, TeamStanding[]>)
    : { 'All Teams': standings };

  if (loading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center h-48">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {Object.entries(groupedStandings).map(([groupName, groupStandings]) => (
        <Card key={groupName}>
          <CardHeader className="pb-3">
            <CardTitle className="font-display text-lg flex items-center gap-2">
              Points Table
              {showGroup && groupName !== 'All Teams' && (
                <Badge variant="secondary">Group {groupName}</Badge>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/50">
                    <TableHead className="w-12 text-center">#</TableHead>
                    <TableHead>Team</TableHead>
                    <TableHead className="text-center">P</TableHead>
                    <TableHead className="text-center">W</TableHead>
                    <TableHead className="text-center">L</TableHead>
                    <TableHead className="text-center">T</TableHead>
                    <TableHead className="text-center">NR</TableHead>
                    <TableHead className="text-center">Pts</TableHead>
                    <TableHead className="text-center">NRR</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {groupStandings.map((standing, index) => (
                    <TableRow key={standing.team_id} className="hover:bg-muted/30">
                      <TableCell className="text-center font-bold">
                        {index + 1}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                            <span className="text-xs font-bold text-primary">
                              {standing.team_short_name.substring(0, 2)}
                            </span>
                          </div>
                          <span className="font-medium">{standing.team_short_name}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-center">{standing.played}</TableCell>
                      <TableCell className="text-center text-green-600 font-medium">
                        {standing.won}
                      </TableCell>
                      <TableCell className="text-center text-red-500">
                        {standing.lost}
                      </TableCell>
                      <TableCell className="text-center text-amber-500">
                        {standing.tied}
                      </TableCell>
                      <TableCell className="text-center text-muted-foreground">
                        {standing.no_result}
                      </TableCell>
                      <TableCell className="text-center">
                        <span className="font-display font-bold text-lg">{standing.points}</span>
                      </TableCell>
                      <TableCell className={`text-center font-mono ${getNRRColorClass(standing.nrr)}`}>
                        {formatNRR(standing.nrr)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
