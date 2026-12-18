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
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      reports: {
        Row: {
          ai_cause: string | null
          ai_status: Database["public"]["Enums"]["ai_status"]
          ai_summary: string | null
          console_errors: NonNullable<Json>
          created_at: string
          failed_requests: NonNullable<Json>
          fix_prompt: string | null
          id: string
          locked: boolean
          message: string
          owner_id: string
          page_path: string | null
          picked_element: Json | null
          recent_clicks: NonNullable<Json>
          screenshot_path: string | null
          site_id: string
          status: Database["public"]["Enums"]["report_status"]
          user_agent: string | null
          viewport: Json | null
        }
        ComputedFields: never
        Insert: {
          ai_cause?: string | null
          ai_status?: Database["public"]["Enums"]["ai_status"]
          ai_summary?: string | null
          console_errors?: NonNullable<Json>
          created_at?: string
          failed_requests?: NonNullable<Json>
          fix_prompt?: string | null
          id?: string
          locked?: boolean
          message: string
          owner_id: string
          page_path?: string | null
          picked_element?: Json | null
          recent_clicks?: NonNullable<Json>
          screenshot_path?: string | null
          site_id: string
          status?: Database["public"]["Enums"]["report_status"]
          user_agent?: string | null
          viewport?: Json | null
        }
        Update: {
          ai_cause?: string | null
          ai_status?: Database["public"]["Enums"]["ai_status"]
          ai_summary?: string | null
          console_errors?: NonNullable<Json>
          created_at?: string
          failed_requests?: NonNullable<Json>
          fix_prompt?: string | null
          id?: string
          locked?: boolean
          message?: string
          owner_id?: string
          page_path?: string | null
          picked_element?: Json | null
          recent_clicks?: NonNullable<Json>
          screenshot_path?: string | null
          site_id?: string
          status?: Database["public"]["Enums"]["report_status"]
          user_agent?: string | null
          viewport?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "reports_site_id_owner_id_fkey"
            columns: ["site_id", "owner_id"]
            isOneToOne: false
            referencedRelation: "sites"
            referencedColumns: ["id", "owner_id"]
          },
        ]
      }
      sites: {
        Row: {
          allowed_origins: string[]
          created_at: string
          first_seen_at: string | null
          id: string
          last_rejected_origin: string | null
          last_seen_at: string | null
          name: string
          owner_id: string
          public_key: string
          url: string
        }
        ComputedFields: never
        Insert: {
          allowed_origins?: string[]
          created_at?: string
          first_seen_at?: string | null
          id?: string
          last_rejected_origin?: string | null
          last_seen_at?: string | null
          name: string
          owner_id?: string
          public_key?: string
          url: string
        }
        Update: {
          allowed_origins?: string[]
          created_at?: string
          first_seen_at?: string | null
          id?: string
          last_rejected_origin?: string | null
          last_seen_at?: string | null
          name?: string
          owner_id?: string
          public_key?: string
          url?: string
        }
        Relationships: []
      }
      subscriptions: {
        Row: {
          current_period_end: string | null
          plan: Database["public"]["Enums"]["plan_tier"]
          status: string
          stripe_customer_id: string | null
          stripe_subscription_id: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          current_period_end?: string | null
          plan?: Database["public"]["Enums"]["plan_tier"]
          status?: string
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          current_period_end?: string | null
          plan?: Database["public"]["Enums"]["plan_tier"]
          status?: string
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      locked_reports: {
        Args: Record<PropertyKey, never>
        Returns: {
          created_at: string
          id: string
          page_path: string
          site_id: string
        }[]
      }
    }
    Enums: {
      ai_status: "pending" | "done" | "fallback" | "skipped"
      plan_tier: "free" | "pro"
      report_status: "new" | "copied" | "resolved"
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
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
      ai_status: ["pending", "done", "fallback", "skipped"],
      plan_tier: ["free", "pro"],
      report_status: ["new", "copied", "resolved"],
    },
  },
} as const
