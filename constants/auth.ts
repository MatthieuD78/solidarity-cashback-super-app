// Configuration des mots de passe par défaut (optionnel)
export const DEFAULT_PASSWORDS = {
  ADMIN: 'Solidarity2024!',
  ASSOCIATION: 'Asso2024!',
  MEMBER: 'Member2024!'
};

// Configuration des codes d'invitation par défaut
export const INVITATION_CODES = {
  ADMIN: 'ADMIN-2024',
  ASSOCIATION: 'ASSO-2024', 
  MEMBER: 'MEMBER-2024'
};

// Messages d'aide pour l'authentification
export const AUTH_HELP_MESSAGES = {
  ADMIN: {
    title: 'Accès Administrateur',
    description: 'Utilisez le code ADMIN-2024 ou contactez le super-admin',
    defaultPassword: 'Mot de passe par défaut: Solidarity2024!'
  },
  ASSOCIATION: {
    title: 'Accès Association',
    description: 'Utilisez le code ASSO-2024 ou demandez à votre admin',
    defaultPassword: 'Mot de passe par défaut: Asso2024!'
  },
  MEMBER: {
    title: 'Accès Membre',
    description: 'Utilisez le code MEMBER-2024 ou inscrivez-vous librement',
    defaultPassword: 'Mot de passe par défaut: Member2024!'
  }
};
