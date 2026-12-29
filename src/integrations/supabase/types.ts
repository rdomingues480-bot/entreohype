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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      articles: {
        Row: {
          author: string | null
          created_at: string
          id: string
          image_url: string | null
          published_at: string
          source_id: string
          summary: string | null
          title: string
          url: string
        }
        ComputedFields: never
        Insert: {
          author?: string | null
          created_at?: string
          id?: string
          image_url?: string | null
          published_at: string
          source_id: string
          summary?: string | null
          title: string
          url: string
        }
        Update: {
          author?: string | null
          created_at?: string
          id?: string
          image_url?: string | null
          published_at?: string
          source_id?: string
          summary?: string | null
          title?: string
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "articles_source_id_fkey"
            columns: ["source_id"]
            isOneToOne: false
            referencedRelation: "sources"
            referencedColumns: ["id"]
          },
        ]
      }
      creator_posts: {
        Row: {
          analysis: Json | null
          caption: string | null
          comments_count: number | null
          created_at: string
          creator_id: string
          formato: string
          id: string
          ig_media_id: string
          like_count: number | null
          media_product_type: string | null
          media_type: string
          media_url: string | null
          permalink: string | null
          posted_at: string
          preview_url: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          analysis?: Json | null
          caption?: string | null
          comments_count?: number | null
          created_at?: string
          creator_id: string
          formato: string
          id?: string
          ig_media_id: string
          like_count?: number | null
          media_product_type?: string | null
          media_type: string
          media_url?: string | null
          permalink?: string | null
          posted_at: string
          preview_url?: string | null
          updated_at?: string
        }
        Update: {
          analysis?: Json | null
          caption?: string | null
          comments_count?: number | null
          created_at?: string
          creator_id?: string
          formato?: string
          id?: string
          ig_media_id?: string
          like_count?: number | null
          media_product_type?: string | null
          media_type?: string
          media_url?: string | null
          permalink?: string | null
          posted_at?: string
          preview_url?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "creator_posts_creator_id_fkey"
            columns: ["creator_id"]
            isOneToOne: false
            referencedRelation: "creators"
            referencedColumns: ["id"]
          },
        ]
      }
      creators: {
        Row: {
          active: boolean
          biography: string | null
          created_at: string
          editoria: string
          followers_count: number | null
          id: string
          last_error: string | null
          last_synced_at: string | null
          media_count: number | null
          name: string | null
          profile_picture_url: string | null
          username: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          biography?: string | null
          created_at?: string
          editoria?: string
          followers_count?: number | null
          id?: string
          last_error?: string | null
          last_synced_at?: string | null
          media_count?: number | null
          name?: string | null
          profile_picture_url?: string | null
          username: string
        }
        Update: {
          active?: boolean
          biography?: string | null
          created_at?: string
          editoria?: string
          followers_count?: number | null
          id?: string
          last_error?: string | null
          last_synced_at?: string | null
          media_count?: number | null
          name?: string | null
          profile_picture_url?: string | null
          username?: string
        }
        Relationships: []
      }
      event_insights: {
        Row: {
          contexto: string | null
          editoria: string
          pesquisado: boolean
          signature: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          contexto?: string | null
          editoria: string
          pesquisado?: boolean
          signature: string
          title: string
          updated_at?: string
        }
        Update: {
          contexto?: string | null
          editoria?: string
          pesquisado?: boolean
          signature?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      instagram_connection: {
        Row: {
          connected_at: string
          id: number
          ig_user_id: string
          ig_username: string | null
          page_id: string
          page_name: string | null
          page_token: string
          token_expires_at: string | null
          user_token: string | null
        }
        ComputedFields: never
        Insert: {
          connected_at?: string
          id?: number
          ig_user_id: string
          ig_username?: string | null
          page_id: string
          page_name?: string | null
          page_token: string
          token_expires_at?: string | null
          user_token?: string | null
        }
        Update: {
          connected_at?: string
          id?: number
          ig_user_id?: string
          ig_username?: string | null
          page_id?: string
          page_name?: string | null
          page_token?: string
          token_expires_at?: string | null
          user_token?: string | null
        }
        Relationships: []
      }
      job_runs: {
        Row: {
          job: string
          last_result: Json | null
          last_run_at: string | null
          locked_until: string | null
          paused_reason: string | null
        }
        ComputedFields: never
        Insert: {
          job: string
          last_result?: Json | null
          last_run_at?: string | null
          locked_until?: string | null
          paused_reason?: string | null
        }
        Update: {
          job?: string
          last_result?: Json | null
          last_run_at?: string | null
          locked_until?: string | null
          paused_reason?: string | null
        }
        Relationships: []
      }
      sources: {
        Row: {
          active: boolean
          created_at: string
          editoria: string
          feed_url: string
          id: string
          last_error: string | null
          last_fetched_at: string | null
          name: string
          slug: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          editoria?: string
          feed_url: string
          id?: string
          last_error?: string | null
          last_fetched_at?: string | null
          name: string
          slug: string
        }
        Update: {
          active?: boolean
          created_at?: string
          editoria?: string
          feed_url?: string
          id?: string
          last_error?: string | null
          last_fetched_at?: string | null
          name?: string
          slug?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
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
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin"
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
      app_role: ["admin"],
    },
  },
} as const
