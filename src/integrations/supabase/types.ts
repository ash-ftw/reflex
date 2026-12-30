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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      action_plans: {
        Row: {
          id: string
          user_id: string
          goal: string
          rationale: string | null
          source: string
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          goal: string
          rationale?: string | null
          source?: string
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          goal?: string
          rationale?: string | null
          source?: string
          created_at?: string
        }
        Relationships: []
      }
      analyses: {
        Row: {
          id: string
          entry_id: string
          user_id: string
          emotions: string[]
          triggers: string[]
          summary: string
          suggestion: string
          model: string
          created_at: string
        }
        Insert: {
          id?: string
          entry_id: string
          user_id: string
          emotions?: string[]
          triggers?: string[]
          summary: string
          suggestion: string
          model: string
          created_at?: string
        }
        Update: {
          id?: string
          entry_id?: string
          user_id?: string
          emotions?: string[]
          triggers?: string[]
          summary?: string
          suggestion?: string
          model?: string
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "analyses_entry_id_user_id_fkey"
            columns: ["entry_id", "user_id"]
            isOneToOne: true
            referencedRelation: "journal_entries"
            referencedColumns: ["id", "user_id"]
          },
        ]
      }
      coach_messages: {
        Row: {
          id: string
          user_id: string
          role: string
          content: string
          is_crisis: boolean
          helpful: boolean | null
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          role: string
          content: string
          is_crisis?: boolean
          helpful?: boolean | null
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          role?: string
          content?: string
          is_crisis?: boolean
          helpful?: boolean | null
          created_at?: string
        }
        Relationships: []
      }
      journal_entries: {
        Row: {
          id: string
          user_id: string
          content: string
          prompt: string | null
          is_crisis: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          content: string
          prompt?: string | null
          is_crisis?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          content?: string
          prompt?: string | null
          is_crisis?: boolean
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      memory_items: {
        Row: {
          id: string
          user_id: string
          context: string
          source: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          context: string
          source?: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          context?: string
          source?: string
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      plan_activities: {
        Row: {
          id: string
          plan_id: string
          user_id: string
          position: number
          title: string
          description: string | null
          duration_minutes: number | null
          completed: boolean
          completed_at: string | null
        }
        Insert: {
          id?: string
          plan_id: string
          user_id: string
          position?: number
          title: string
          description?: string | null
          duration_minutes?: number | null
          completed?: boolean
          completed_at?: string | null
        }
        Update: {
          id?: string
          plan_id?: string
          user_id?: string
          position?: number
          title?: string
          description?: string | null
          duration_minutes?: number | null
          completed?: boolean
          completed_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "plan_activities_plan_id_user_id_fkey"
            columns: ["plan_id", "user_id"]
            isOneToOne: false
            referencedRelation: "action_plans"
            referencedColumns: ["id", "user_id"]
          },
        ]
      }
      admin_notifications: {
        Row: {
          admin_user_id: string
          checkin_id: string
          created_at: string
          id: string
          kind: string
          read_at: string | null
        }
        Insert: {
          admin_user_id: string
          checkin_id: string
          created_at?: string
          id?: string
          kind?: string
          read_at?: string | null
        }
        Update: {
          admin_user_id?: string
          checkin_id?: string
          created_at?: string
          id?: string
          kind?: string
          read_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "admin_notifications_checkin_id_fkey"
            columns: ["checkin_id"]
            isOneToOne: false
            referencedRelation: "checkins"
            referencedColumns: ["id"]
          },
        ]
      }
      checkins: {
        Row: {
          mood: string | null
          motivation_level: number | null
          analysis_status: string
          ai_model: string | null
          ai_insight: string | null
          ai_summary: string | null
          confidence_level: number | null
          created_at: string
          energy_level: number | null
          entry_text: string
          id: string
          is_crisis: boolean
          primary_emotion: string | null
          resources_helpful: boolean | null
          reviewed_at: string | null
          reviewed_by: string | null
          reviewer_note: string | null
          safety_responded_at: string | null
          safety_status: string | null
          stress_level: number | null
          triggers: string[] | null
          user_id: string
        }
        Insert: {
          mood?: string | null
          motivation_level?: number | null
          analysis_status?: string
          ai_model?: string | null
          ai_insight?: string | null
          ai_summary?: string | null
          confidence_level?: number | null
          created_at?: string
          energy_level?: number | null
          entry_text?: string
          id?: string
          is_crisis?: boolean
          primary_emotion?: string | null
          resources_helpful?: boolean | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          reviewer_note?: string | null
          safety_responded_at?: string | null
          safety_status?: string | null
          stress_level?: number | null
          triggers?: string[] | null
          user_id: string
        }
        Update: {
          mood?: string | null
          motivation_level?: number | null
          analysis_status?: string
          ai_model?: string | null
          ai_insight?: string | null
          ai_summary?: string | null
          confidence_level?: number | null
          created_at?: string
          energy_level?: number | null
          entry_text?: string
          id?: string
          is_crisis?: boolean
          primary_emotion?: string | null
          resources_helpful?: boolean | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          reviewer_note?: string | null
          safety_responded_at?: string | null
          safety_status?: string | null
          stress_level?: number | null
          triggers?: string[] | null
          user_id?: string
        }
        Relationships: []
      }
      microtasks: {
        Row: {
          category: string | null
          checkin_id: string
          completed: boolean
          completed_at: string | null
          created_at: string
          description: string | null
          duration_minutes: number | null
          id: string
          title: string
          user_id: string
        }
        Insert: {
          category?: string | null
          checkin_id: string
          completed?: boolean
          completed_at?: string | null
          created_at?: string
          description?: string | null
          duration_minutes?: number | null
          id?: string
          title: string
          user_id: string
        }
        Update: {
          category?: string | null
          checkin_id?: string
          completed?: boolean
          completed_at?: string | null
          created_at?: string
          description?: string | null
          duration_minutes?: number | null
          id?: string
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "microtasks_checkin_id_fkey"
            columns: ["checkin_id"]
            isOneToOne: false
            referencedRelation: "checkins"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          ai_consent: boolean
          ai_consent_at: string | null
          memory_enabled: boolean
          age_range: string | null
          communication_style: string | null
          created_at: string
          display_name: string | null
          goals: string[] | null
          id: string
          occupation: string | null
          onboarding_completed: boolean
          updated_at: string
        }
        Insert: {
          ai_consent?: boolean
          ai_consent_at?: string | null
          memory_enabled?: boolean
          age_range?: string | null
          communication_style?: string | null
          created_at?: string
          display_name?: string | null
          goals?: string[] | null
          id: string
          occupation?: string | null
          onboarding_completed?: boolean
          updated_at?: string
        }
        Update: {
          ai_consent?: boolean
          ai_consent_at?: string | null
          memory_enabled?: boolean
          age_range?: string | null
          communication_style?: string | null
          created_at?: string
          display_name?: string | null
          goals?: string[] | null
          id?: string
          occupation?: string | null
          onboarding_completed?: boolean
          updated_at?: string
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
          role: Database["public"]["Enums"]["app_role"]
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
      [_ in never]: never
    }
    Functions: {
      consume_ai_quota: { Args: never; Returns: boolean }
      delete_own_account: { Args: never; Returns: undefined }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "moderator" | "user"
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
      app_role: ["admin", "moderator", "user"],
    },
  },
} as const
