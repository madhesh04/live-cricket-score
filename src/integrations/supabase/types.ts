export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      ball_events: {
        Row: {
          ball_number: number
          bowler_id: string
          created_at: string
          extras_runs: number
          extras_type: Database["public"]["Enums"]["extras_type"]
          fielder_id: string | null
          id: string
          innings: number
          is_boundary_four: boolean
          is_boundary_six: boolean
          is_deleted: boolean
          is_legal_delivery: boolean
          is_wicket: boolean
          match_id: string
          non_striker_id: string
          over_number: number
          runs: number
          striker_id: string
          timestamp: string
          wicket_player_id: string | null
          wicket_type: Database["public"]["Enums"]["wicket_type"]
        }
        Insert: {
          ball_number: number
          bowler_id: string
          created_at?: string
          extras_runs?: number
          extras_type?: Database["public"]["Enums"]["extras_type"]
          fielder_id?: string | null
          id?: string
          innings: number
          is_boundary_four?: boolean
          is_boundary_six?: boolean
          is_deleted?: boolean
          is_legal_delivery?: boolean
          is_wicket?: boolean
          match_id: string
          non_striker_id: string
          over_number: number
          runs?: number
          striker_id: string
          timestamp?: string
          wicket_player_id?: string | null
          wicket_type?: Database["public"]["Enums"]["wicket_type"]
        }
        Update: {
          ball_number?: number
          bowler_id?: string
          created_at?: string
          extras_runs?: number
          extras_type?: Database["public"]["Enums"]["extras_type"]
          fielder_id?: string | null
          id?: string
          innings?: number
          is_boundary_four?: boolean
          is_boundary_six?: boolean
          is_deleted?: boolean
          is_legal_delivery?: boolean
          is_wicket?: boolean
          match_id?: string
          non_striker_id?: string
          over_number?: number
          runs?: number
          striker_id?: string
          timestamp?: string
          wicket_player_id?: string | null
          wicket_type?: Database["public"]["Enums"]["wicket_type"]
        }
        Relationships: [
          {
            foreignKeyName: "ball_events_bowler_id_fkey"
            columns: ["bowler_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ball_events_fielder_id_fkey"
            columns: ["fielder_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ball_events_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: false
            referencedRelation: "matches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ball_events_non_striker_id_fkey"
            columns: ["non_striker_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ball_events_striker_id_fkey"
            columns: ["striker_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ball_events_wicket_player_id_fkey"
            columns: ["wicket_player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      matches: {
        Row: {
          break_audio_enabled: boolean
          break_duration_seconds: number | null
          break_started_at: string | null
          created_at: string
          crowd_audio_enabled: boolean | null
          crowd_audio_started_at: string | null
          current_innings: number | null
          id: string
          is_break_active: boolean | null
          is_super_over: boolean | null
          match_date: string | null
          parent_match_id: string | null
          result: string | null
          show_summary_on_live: boolean | null
          status: Database["public"]["Enums"]["match_status"]
          team_a_id: string
          team_a_wicket_limit: number | null
          team_b_id: string
          team_b_wicket_limit: number | null
          toss_decision: string | null
          toss_winner_id: string | null
          total_overs: number
          tournament_id: string | null
          updated_at: string
          venue: string | null
          winner_team_id: string | null
        }
        Insert: {
          break_audio_enabled?: boolean
          break_duration_seconds?: number | null
          break_started_at?: string | null
          created_at?: string
          crowd_audio_enabled?: boolean | null
          crowd_audio_started_at?: string | null
          current_innings?: number | null
          id?: string
          is_break_active?: boolean | null
          is_super_over?: boolean | null
          match_date?: string | null
          parent_match_id?: string | null
          result?: string | null
          show_summary_on_live?: boolean | null
          status?: Database["public"]["Enums"]["match_status"]
          team_a_id: string
          team_a_wicket_limit?: number | null
          team_b_id: string
          team_b_wicket_limit?: number | null
          toss_decision?: string | null
          toss_winner_id?: string | null
          total_overs?: number
          tournament_id?: string | null
          updated_at?: string
          venue?: string | null
          winner_team_id?: string | null
        }
        Update: {
          break_audio_enabled?: boolean
          break_duration_seconds?: number | null
          break_started_at?: string | null
          created_at?: string
          crowd_audio_enabled?: boolean | null
          crowd_audio_started_at?: string | null
          current_innings?: number | null
          id?: string
          is_break_active?: boolean | null
          is_super_over?: boolean | null
          match_date?: string | null
          parent_match_id?: string | null
          result?: string | null
          show_summary_on_live?: boolean | null
          status?: Database["public"]["Enums"]["match_status"]
          team_a_id?: string
          team_a_wicket_limit?: number | null
          team_b_id?: string
          team_b_wicket_limit?: number | null
          toss_decision?: string | null
          toss_winner_id?: string | null
          total_overs?: number
          tournament_id?: string | null
          updated_at?: string
          venue?: string | null
          winner_team_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "matches_team_a_id_fkey"
            columns: ["team_a_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "matches_team_b_id_fkey"
            columns: ["team_b_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "matches_toss_winner_id_fkey"
            columns: ["toss_winner_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "matches_tournament_id_fkey"
            columns: ["tournament_id"]
            isOneToOne: false
            referencedRelation: "tournaments"
            referencedColumns: ["id"]
          },
        ]
      }
      players: {
        Row: {
          created_at: string
          id: string
          jersey_number: number | null
          name: string
          role: Database["public"]["Enums"]["player_role"]
          team_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          jersey_number?: number | null
          name: string
          role?: Database["public"]["Enums"]["player_role"]
          team_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          jersey_number?: number | null
          name?: string
          role?: Database["public"]["Enums"]["player_role"]
          team_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "players_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
      teams: {
        Row: {
          created_at: string
          id: string
          logo_url: string | null
          name: string
          short_name: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          logo_url?: string | null
          name: string
          short_name: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          logo_url?: string | null
          name?: string
          short_name?: string
          updated_at?: string
        }
        Relationships: []
      }
      tournament_teams: {
        Row: {
          created_at: string
          group_name: string | null
          id: string
          team_id: string
          tournament_id: string
        }
        Insert: {
          created_at?: string
          group_name?: string | null
          id?: string
          team_id: string
          tournament_id: string
        }
        Update: {
          created_at?: string
          group_name?: string | null
          id?: string
          team_id?: string
          tournament_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tournament_teams_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tournament_teams_tournament_id_fkey"
            columns: ["tournament_id"]
            isOneToOne: false
            referencedRelation: "tournaments"
            referencedColumns: ["id"]
          },
        ]
      }
      tournaments: {
        Row: {
          created_at: string
          description: string | null
          end_date: string | null
          format: Database["public"]["Enums"]["tournament_format"]
          id: string
          loss_points: number
          name: string
          no_result_points: number
          overs_per_match: number
          start_date: string | null
          status: Database["public"]["Enums"]["tournament_status"]
          tie_points: number
          updated_at: string
          venue: string | null
          win_points: number
        }
        Insert: {
          created_at?: string
          description?: string | null
          end_date?: string | null
          format?: Database["public"]["Enums"]["tournament_format"]
          id?: string
          loss_points?: number
          name: string
          no_result_points?: number
          overs_per_match?: number
          start_date?: string | null
          status?: Database["public"]["Enums"]["tournament_status"]
          tie_points?: number
          updated_at?: string
          venue?: string | null
          win_points?: number
        }
        Update: {
          created_at?: string
          description?: string | null
          end_date?: string | null
          format?: Database["public"]["Enums"]["tournament_format"]
          id?: string
          loss_points?: number
          name?: string
          no_result_points?: number
          overs_per_match?: number
          start_date?: string | null
          status?: Database["public"]["Enums"]["tournament_status"]
          tie_points?: number
          updated_at?: string
          venue?: string | null
          win_points?: number
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      innings_summary: {
        Row: {
          current_over: number | null
          innings: number | null
          legal_balls: number | null
          match_id: string | null
          total_runs: number | null
          wickets: number | null
        }
        Relationships: [
          {
            foreignKeyName: "ball_events_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: false
            referencedRelation: "matches"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      delete_own_account: {
        Args: never
        Returns: undefined
      }
      undo_delivery: {
        Args: { _ball_id: string }
        Returns: undefined
      }
      get_user_role: {
        Args: { _user_id: string }
        Returns: Database["public"]["Enums"]["app_role"]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "user"
      extras_type: "none" | "wide" | "no_ball" | "bye" | "leg_bye" | "penalty"
      match_status: "scheduled" | "live" | "completed"
      player_role: "batsman" | "bowler" | "all_rounder" | "wicket_keeper"
      tournament_format:
        | "round_robin"
        | "knockout"
        | "group_knockout"
        | "league"
      tournament_status: "draft" | "active" | "completed"
      wicket_type:
        | "none"
        | "bowled"
        | "caught"
        | "lbw"
        | "run_out"
        | "stumped"
        | "hit_wicket"
        | "retired"
        | "timed_out"
        | "obstructing"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "user"],
      extras_type: ["none", "wide", "no_ball", "bye", "leg_bye", "penalty"],
      match_status: ["scheduled", "live", "completed"],
      player_role: ["batsman", "bowler", "all_rounder", "wicket_keeper"],
      tournament_format: [
        "round_robin",
        "knockout",
        "group_knockout",
        "league",
      ],
      tournament_status: ["draft", "active", "completed"],
      wicket_type: [
        "none",
        "bowled",
        "caught",
        "lbw",
        "run_out",
        "stumped",
        "hit_wicket",
        "retired",
        "timed_out",
        "obstructing",
      ],
    },
  },
} as const
