export type Json =
  string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: '17.2';
  };
  graphql_public: {
    Tables: {
      [_ in never]: never;
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      graphql: {
        Args: {
          extensions?: Json;
          operationName?: string;
          query?: string;
          variables?: Json;
        };
        Returns: Json;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
  public: {
    Tables: {
      chat_group_members: {
        Row: {
          group_id: string;
          joined_at: string;
          user_id: string;
        };
        Insert: {
          group_id: string;
          user_id?: string;
        };
        Update: {
          group_id?: string;
        };
        Relationships: [];
      };
      chat_messages: {
        Row: {
          body: string;
          created_at: string;
          deleted_at: string | null;
          deleted_by: string | null;
          edited_at: string | null;
          group_id: string;
          id: string;
          user_id: string;
        };
        Insert: {
          body: string;
          group_id: string;
          user_id?: string;
        };
        Update: {
          body?: string;
          deleted_at?: string | null;
          deleted_by?: string | null;
        };
        Relationships: [];
      };
      chat_join_requests: {
        Row: {
          created_at: string;
          group_id: string;
          user_id: string;
        };
        Insert: {
          group_id: string;
          user_id?: string;
        };
        Update: {
          group_id?: string;
        };
        Relationships: [];
      };
      chat_groups: {
        Row: {
          approved_at: string | null;
          approved_by: string | null;
          created_at: string;
          created_by: string;
          id: string;
          media_type: Database['public']['Enums']['media_type'] | null;
          name: string;
          tmdb_id: number | null;
        };
        Insert: {
          description?: string | null;
          entry?: string;
          media_type?: Database['public']['Enums']['media_type'] | null;
          tmdb_id?: number | null;
          name: string;
          created_by?: string;
        };
        Update: {
          name?: string;
        };
        Relationships: [];
      };
      imdb_imports: {
        Row: {
          created_at: string;
          destination: string;
          failed: Json;
          file_name: string | null;
          finished_at: string | null;
          id: string;
          imported: number;
          kind: string;
          skipped: number;
          status: string;
          total: number;
          user_id: string;
        };
        Insert: {
          destination: string;
          file_name?: string | null;
          id?: string;
          kind: string;
          total?: number;
          user_id?: string;
        };
        Update: {
          destination?: string;
          failed?: Json;
          finished_at?: string | null;
          imported?: number;
          skipped?: number;
          status?: string;
        };
        Relationships: [];
      };
      imdb_map: {
        Row: {
          fetched_at: string;
          imdb_id: string;
          kind: string;
          media_type: Database['public']['Enums']['media_type'] | null;
          tmdb_id: number | null;
        };
        Insert: {
          fetched_at?: string;
          imdb_id: string;
          kind: string;
          media_type?: Database['public']['Enums']['media_type'] | null;
          tmdb_id?: number | null;
        };
        Update: {
          fetched_at?: string;
          kind?: string;
          media_type?: Database['public']['Enums']['media_type'] | null;
          tmdb_id?: number | null;
        };
        Relationships: [];
      };
      bug_reports: {
        Row: {
          created_at: string;
          description: string;
          device_info: NonNullable<Json>;
          error_code: string | null;
          id: number;
          resolved_at: string | null;
          screen: string;
          screenshot_path: string | null;
          status: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          description: string;
          device_info?: NonNullable<Json>;
          error_code?: string | null;
          id?: never;
          resolved_at?: string | null;
          screen: string;
          screenshot_path?: string | null;
          status?: string;
          user_id?: string;
        };
        Update: {
          created_at?: string;
          description?: string;
          device_info?: NonNullable<Json>;
          error_code?: string | null;
          id?: never;
          resolved_at?: string | null;
          screen?: string;
          screenshot_path?: string | null;
          status?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      external_ratings: {
        Row: {
          fetched_at: string;
          imdb_id: string;
          imdb_rating: number | null;
          imdb_votes: number | null;
          metacritic: number | null;
          raw: NonNullable<Json>;
          rotten_tomatoes: number | null;
        };
        ComputedFields: never;
        Insert: {
          fetched_at?: string;
          imdb_id: string;
          imdb_rating?: number | null;
          imdb_votes?: number | null;
          metacritic?: number | null;
          raw: NonNullable<Json>;
          rotten_tomatoes?: number | null;
        };
        Update: {
          fetched_at?: string;
          imdb_id?: string;
          imdb_rating?: number | null;
          imdb_votes?: number | null;
          metacritic?: number | null;
          raw?: NonNullable<Json>;
          rotten_tomatoes?: number | null;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          app_tour_seen_at: string | null;
          avatar_url: string | null;
          created_at: string;
          display_name: string | null;
          favorite_genres: string[];
          genres_prompted_at: string | null;
          id: string;
          onboarding_finished_at: string | null;
          role: string;
          show_translate: boolean;
          show_watching: boolean;
          theme: string;
        };
        ComputedFields: never;
        Insert: {
          app_tour_seen_at?: string | null;
          avatar_url?: string | null;
          created_at?: string;
          display_name?: string | null;
          favorite_genres?: string[];
          genres_prompted_at?: string | null;
          id: string;
          onboarding_finished_at?: string | null;
          role?: string;
          show_translate?: boolean;
          show_watching?: boolean;
          theme?: string;
        };
        Update: {
          app_tour_seen_at?: string | null;
          avatar_url?: string | null;
          created_at?: string;
          display_name?: string | null;
          favorite_genres?: string[];
          genres_prompted_at?: string | null;
          id?: string;
          onboarding_finished_at?: string | null;
          role?: string;
          show_translate?: boolean;
          show_watching?: boolean;
          theme?: string;
        };
        Relationships: [];
      };
      invites: {
        Row: {
          accepted_at: string | null;
          created_at: string;
          email: string;
          expires_at: string;
          id: string;
          invited_by: string | null;
          name: string | null;
          note: string | null;
          revoked_at: string | null;
          role: string;
          status: string;
          token: string;
        };
        ComputedFields: never;
        Insert: {
          accepted_at?: string | null;
          created_at?: string;
          email: string;
          expires_at?: string;
          id?: string;
          invited_by?: string | null;
          name?: string | null;
          note?: string | null;
          revoked_at?: string | null;
          role?: string;
          status?: string;
          token?: string;
        };
        Update: {
          accepted_at?: string | null;
          created_at?: string;
          email?: string;
          expires_at?: string;
          id?: string;
          invited_by?: string | null;
          name?: string | null;
          note?: string | null;
          revoked_at?: string | null;
          role?: string;
          status?: string;
          token?: string;
        };
        Relationships: [];
      };
      recently_viewed: {
        Row: {
          media_type: Database['public']['Enums']['media_type'];
          tmdb_id: number;
          user_id: string;
          viewed_at: string;
        };
        ComputedFields: never;
        Insert: {
          media_type: Database['public']['Enums']['media_type'];
          tmdb_id: number;
          user_id?: string;
          viewed_at?: string;
        };
        Update: {
          media_type?: Database['public']['Enums']['media_type'];
          tmdb_id?: number;
          user_id?: string;
          viewed_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'recently_viewed_media_type_tmdb_id_fkey';
            columns: ['media_type', 'tmdb_id'];
            isOneToOne: false;
            referencedRelation: 'titles';
            referencedColumns: ['media_type', 'tmdb_id'];
          },
        ];
      };
      reprises: {
        Row: {
          criada_em: string;
          dados: NonNullable<Json>;
          datas_conferidas_em: string | null;
          fora: string[];
          inicio: string;
          tipo: string;
          user_id: string;
          vista_em: string | null;
        };
        ComputedFields: never;
        Insert: {
          criada_em?: string;
          dados: NonNullable<Json>;
          datas_conferidas_em?: string | null;
          fora?: string[];
          inicio: string;
          tipo: string;
          user_id: string;
          vista_em?: string | null;
        };
        Update: {
          criada_em?: string;
          dados?: NonNullable<Json>;
          datas_conferidas_em?: string | null;
          fora?: string[];
          inicio?: string;
          tipo?: string;
          user_id?: string;
          vista_em?: string | null;
        };
        Relationships: [];
      };
      season_runtimes: {
        Row: {
          episodios: number;
          episodios_com_duracao: number;
          fetched_at: string;
          minutos: number;
          season_number: number;
          tmdb_id: number;
        };
        ComputedFields: never;
        Insert: {
          episodios: number;
          episodios_com_duracao: number;
          fetched_at?: string;
          minutos: number;
          season_number: number;
          tmdb_id: number;
        };
        Update: {
          episodios?: number;
          episodios_com_duracao?: number;
          fetched_at?: string;
          minutos?: number;
          season_number?: number;
          tmdb_id?: number;
        };
        Relationships: [];
      };
      selos: {
        Row: {
          criado_em: string;
          id: number;
          temporada: number | null;
          tipo: string;
          tmdb_id: number;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          criado_em?: string;
          id?: never;
          temporada?: number | null;
          tipo: string;
          tmdb_id: number;
          user_id?: string;
        };
        Update: {
          criado_em?: string;
          id?: never;
          temporada?: number | null;
          tipo?: string;
          tmdb_id?: number;
          user_id?: string;
        };
        Relationships: [];
      };
      titles: {
        Row: {
          details: NonNullable<Json>;
          fetched_at: string;
          imdb_id: string | null;
          media_type: Database['public']['Enums']['media_type'];
          poster_path: string | null;
          season_count: number | null;
          title: string;
          tmdb_id: number;
          tmdb_vote_average: number | null;
          year: number | null;
        };
        ComputedFields: never;
        Insert: {
          details: NonNullable<Json>;
          fetched_at?: string;
          imdb_id?: string | null;
          media_type: Database['public']['Enums']['media_type'];
          poster_path?: string | null;
          season_count?: number | null;
          title: string;
          tmdb_id: number;
          tmdb_vote_average?: number | null;
          year?: number | null;
        };
        Update: {
          details?: NonNullable<Json>;
          fetched_at?: string;
          imdb_id?: string | null;
          media_type?: Database['public']['Enums']['media_type'];
          poster_path?: string | null;
          season_count?: number | null;
          title?: string;
          tmdb_id?: number;
          tmdb_vote_average?: number | null;
          year?: number | null;
        };
        Relationships: [];
      };
      translations: {
        Row: {
          created_at: string;
          model: string;
          source_hash: string;
          source_text: string;
          translated_text: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          model: string;
          source_hash: string;
          source_text: string;
          translated_text: string;
        };
        Update: {
          created_at?: string;
          model?: string;
          source_hash?: string;
          source_text?: string;
          translated_text?: string;
        };
        Relationships: [];
      };
      watch_entries: {
        Row: {
          comment: string | null;
          created_at: string;
          id: string;
          media_type: Database['public']['Enums']['media_type'];
          score: number | null;
          score_acting: number | null;
          score_audiovisual: number | null;
          score_story: number | null;
          season_number: number | null;
          tmdb_id: number;
          updated_at: string;
          user_id: string;
          watched_on: string;
        };
        ComputedFields: never;
        Insert: {
          comment?: string | null;
          created_at?: string;
          id?: string;
          media_type: Database['public']['Enums']['media_type'];
          score?: number | null;
          score_acting?: number | null;
          score_audiovisual?: number | null;
          score_story?: number | null;
          season_number?: number | null;
          tmdb_id: number;
          updated_at?: string;
          user_id?: string;
          watched_on?: string;
        };
        Update: {
          comment?: string | null;
          created_at?: string;
          id?: string;
          media_type?: Database['public']['Enums']['media_type'];
          score?: number | null;
          score_acting?: number | null;
          score_audiovisual?: number | null;
          score_story?: number | null;
          season_number?: number | null;
          tmdb_id?: number;
          updated_at?: string;
          user_id?: string;
          watched_on?: string;
        };
        Relationships: [];
      };
      watching_now: {
        Row: {
          episode_number: number | null;
          media_type: Database['public']['Enums']['media_type'];
          season_number: number | null;
          started_at: string;
          tmdb_id: number;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          episode_number?: number | null;
          media_type: Database['public']['Enums']['media_type'];
          season_number?: number | null;
          started_at?: string;
          tmdb_id: number;
          updated_at?: string;
          user_id?: string;
        };
        Update: {
          episode_number?: number | null;
          media_type?: Database['public']['Enums']['media_type'];
          season_number?: number | null;
          started_at?: string;
          tmdb_id?: number;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      watchlist: {
        Row: {
          added_at: string;
          media_type: Database['public']['Enums']['media_type'];
          tmdb_id: number;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          added_at?: string;
          media_type: Database['public']['Enums']['media_type'];
          tmdb_id: number;
          user_id?: string;
        };
        Update: {
          added_at?: string;
          media_type?: Database['public']['Enums']['media_type'];
          tmdb_id?: number;
          user_id?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      aprovar_grupo: {
        Args: {
          p_id: string;
        };
        Returns: undefined;
      };
      apagar_mensagem: {
        Args: {
          p_id: string;
        };
        Returns: undefined;
      };
      editar_mensagem: {
        Args: {
          p_body: string;
          p_id: string;
        };
        Returns: undefined;
      };
      mensagens_do_grupo: {
        Args: {
          p_antes?: string;
          p_id: string;
        };
        Returns: {
          apagada: boolean;
          avatar_url: string | null;
          body: string;
          created_at: string;
          display_name: string;
          editada: boolean;
          id: string;
          user_id: string;
        }[];
      };
      marcar_lido: {
        Args: {
          p_id: string;
        };
        Returns: undefined;
      };
      pedidos_do_grupo: {
        Args: {
          p_id: string;
        };
        Returns: {
          avatar_url: string | null;
          display_name: string;
          user_id: string;
        }[];
      };
      responder_pedido: {
        Args: {
          p_aceitar: boolean;
          p_grupo: string;
          p_usuario: string;
        };
        Returns: undefined;
      };
      membros_do_grupo: {
        Args: {
          p_id: string;
        };
        Returns: {
          avatar_url: string | null;
          display_name: string;
          user_id: string;
        }[];
      };
      grupos_visiveis: {
        Args: Record<PropertyKey, never>;
        Returns: {
          aprovado: boolean;
          created_by: string;
          criador: string;
          id: string;
          media_type: Database['public']['Enums']['media_type'] | null;
          membros: number;
          name: string;
          poster_path: string | null;
          sou_membro: boolean;
          titulo: string | null;
          tmdb_id: number | null;
          ultima_autor: string | null;
          ultima_em: string | null;
          ultima_texto: string | null;
          amostra: { nome: string; avatarUrl: string | null }[] | null;
          criado_em: string;
          descricao: string | null;
          entrada: string;
          nao_lidas: number;
          pedi: boolean;
          pedidos: number;
          ultima_autor_id: string | null;
        }[];
      };
      assistindo_agora_feed: {
        Args: {
          limite?: number;
        };
        Returns: {
          avatar_url: string | null;
          display_name: string;
          episode_number: number | null;
          media_type: Database['public']['Enums']['media_type'];
          poster_path: string | null;
          season_number: number | null;
          grupo: string;
          title: string;
          tmdb_id: number;
          updated_at: string;
          user_id: string;
        }[];
      };
      avaliacoes_do_titulo: {
        Args: {
          p_media_type: string;
          p_tmdb_id: number;
        };
        Returns: {
          avatar_url: string | null;
          comment: string | null;
          display_name: string;
          id: string;
          score: number | null;
          score_acting: number | null;
          score_audiovisual: number | null;
          score_story: number | null;
          season_number: number | null;
          updated_at: string;
          user_id: string;
          watched_on: string;
        }[];
      };
      ranking_selos: {
        Args: {
          limite?: number;
          periodo?: string;
        };
        Returns: {
          poster_path: string | null;
          quem: Json;
          temporada: number | null;
          tipo: string;
          title: string | null;
          tmdb_id: number;
          total: number;
          ultimo_selo: string;
          year: number | null;
        }[];
      };
      selos_do_titulo: {
        Args: {
          p_tipo: string;
          p_tmdb_id: number;
        };
        Returns: {
          avatar_url: string | null;
          criado_em: string;
          display_name: string;
          temporada: number | null;
          user_id: string;
        }[];
      };
    };
    Enums: {
      media_type: 'movie' | 'tv';
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, 'public'>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema['Tables'] &
        DefaultSchema['Views'])
    ? (DefaultSchema['Tables'] &
        DefaultSchema['Views'])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema['Enums'] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums']
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums'][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema['Enums']
    ? DefaultSchema['Enums'][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema['CompositeTypes'] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes']
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes'][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema['CompositeTypes']
    ? DefaultSchema['CompositeTypes'][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      media_type: ['movie', 'tv'],
    },
  },
} as const;
