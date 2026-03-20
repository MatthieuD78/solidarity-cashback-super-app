import { supabase } from './supabase';

export interface InvitationCode {
  id: string;
  code: string;
  role: 'ADMIN' | 'ASSOCIATION' | 'MEMBER';
  max_uses: number;
  used_count: number;
  expires_at?: string;
  created_by: string;
  association_id?: string;
}

class InvitationService {
  // Vérifier si un code d'invitation est valide
  async validateInvitationCode(code: string, role: string): Promise<boolean> {
    try {
      const { data, error } = await supabase
        .from('invitation_codes')
        .select('*')
        .eq('code', code)
        .eq('role', role)
        .single();

      if (error || !data) return false;

      // Vérifier si le code n'est pas expiré
      if (data.expires_at && new Date(data.expires_at) < new Date()) {
        return false;
      }

      // Vérifier si le code n'a pas dépassé le nombre d'utilisations
      if (data.used_count >= data.max_uses) {
        return false;
      }

      return true;
    } catch (error) {
      console.error('Error validating invitation code:', error);
      return false;
    }
  }

  // Utiliser un code d'invitation
  async useInvitationCode(code: string, role: string): Promise<boolean> {
    try {
      const { error } = await supabase.rpc('use_invitation_code', {
        p_code: code,
        p_role: role
      });

      return !error;
    } catch (error) {
      console.error('Error using invitation code:', error);
      return false;
    }
  }

  // Générer un nouveau code d'invitation (admin seulement)
  async generateInvitationCode(
    role: 'ADMIN' | 'ASSOCIATION' | 'MEMBER',
    maxUses: number = 1,
    associationId?: string,
    expiresAt?: Date
  ): Promise<string | null> {
    try {
      const code = this.generateRandomCode();
      const { data, error } = await supabase
        .from('invitation_codes')
        .insert({
          code,
          role,
          max_uses: maxUses,
          used_count: 0,
          expires_at: expiresAt?.toISOString(),
          association_id: associationId,
          created_by: (await supabase.auth.getUser()).data.user?.id
        })
        .select('code')
        .single();

      if (error) throw error;
      return data?.code || null;
    } catch (error) {
      console.error('Error generating invitation code:', error);
      return null;
    }
  }

  // Lister les codes d'invitation (admin seulement)
  async listInvitationCodes(): Promise<InvitationCode[]> {
    try {
      const { data, error } = await supabase
        .from('invitation_codes')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error('Error listing invitation codes:', error);
      return [];
    }
  }

  private generateRandomCode(): string {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let result = '';
    for (let i = 0; i < 8; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  }
}

export const invitationService = new InvitationService();
