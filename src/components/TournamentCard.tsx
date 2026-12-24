import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Trophy, Calendar, MapPin, Users, Play, Eye, Trash2 } from 'lucide-react';
import type { Tournament } from '@/types/tournament';

interface TournamentCardProps {
  tournament: Tournament;
  teamCount: number;
  matchCount: number;
  onView: (id: string) => void;
  onManage?: (id: string) => void;
  onDelete?: (id: string) => void;
}

const formatLabels: Record<string, string> = {
  round_robin: 'Round Robin',
  knockout: 'Knockout',
  group_knockout: 'Group + Knockout',
  league: 'League',
};

const statusColors: Record<string, string> = {
  draft: 'bg-muted text-muted-foreground',
  active: 'bg-primary text-primary-foreground',
  completed: 'bg-secondary text-secondary-foreground',
};

export function TournamentCard({
  tournament,
  teamCount,
  matchCount,
  onView,
  onManage,
  onDelete,
}: TournamentCardProps) {
  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
              <Trophy className="w-5 h-5 text-primary" />
            </div>
            <div>
              <CardTitle className="font-display text-lg">{tournament.name}</CardTitle>
              <div className="flex items-center gap-2 mt-1">
                <Badge variant="secondary" className="text-xs">
                  {formatLabels[tournament.format]}
                </Badge>
                <Badge className={statusColors[tournament.status]}>
                  {tournament.status.charAt(0).toUpperCase() + tournament.status.slice(1)}
                </Badge>
              </div>
            </div>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
          <span className="flex items-center gap-1">
            <Users className="w-4 h-4" />
            {teamCount} Teams
          </span>
          <span className="flex items-center gap-1">
            <Play className="w-4 h-4" />
            {matchCount} Matches
          </span>
          {tournament.venue && (
            <span className="flex items-center gap-1">
              <MapPin className="w-4 h-4" />
              {tournament.venue}
            </span>
          )}
          {tournament.start_date && (
            <span className="flex items-center gap-1">
              <Calendar className="w-4 h-4" />
              {new Date(tournament.start_date).toLocaleDateString()}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 pt-2">
          <Button variant="outline" size="sm" onClick={() => onView(tournament.id)}>
            <Eye className="w-4 h-4 mr-1" /> View
          </Button>
          {onManage && tournament.status !== 'completed' && (
            <Button size="sm" onClick={() => onManage(tournament.id)}>
              Manage
            </Button>
          )}
          {onDelete && tournament.status === 'draft' && (
            <Button
              variant="ghost"
              size="icon"
              className="text-destructive hover:text-destructive hover:bg-destructive/10 ml-auto"
              onClick={() => onDelete(tournament.id)}
            >
              <Trash2 className="w-4 h-4" />
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
