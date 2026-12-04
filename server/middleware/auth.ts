import type { Request, Response, NextFunction } from 'express';
import type { RoleSlug } from '../../src/types/domain.ts';

export interface AuthenticatedRequest extends Request {
  auth?: {
    userId: string;
    email?: string;
    roles: RoleSlug[];
  };
}

/**
 * Middleware estrutural de autenticação via Bearer JWT (Supabase Auth).
 * A validação criptográfica contra o projeto Supabase será ativada na Etapa 3
 * após o provisionamento do ambiente e definição das variáveis de servidor.
 */
export function requireBearerToken(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({
      error: 'Autenticação obrigatória',
      code: 'AUTH_MISSING_TOKEN',
    });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({
      error: 'Token de acesso inválido',
      code: 'AUTH_EMPTY_TOKEN',
    });
    return;
  }

  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_ANON_KEY) {
    res.status(503).json({
      error: 'Projeto Supabase ainda não configurado no servidor.',
      code: 'SUPABASE_NOT_CONFIGURED',
    });
    return;
  }

  next();
}

export function requireAnyRole(allowedRoles: RoleSlug[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    const userRoles = req.auth?.roles ?? [];
    const hasPermission = allowedRoles.some((role) => userRoles.includes(role));

    if (!hasPermission) {
      res.status(403).json({
        error: 'Permissão insuficiente para esta operação.',
        code: 'RBAC_FORBIDDEN',
      });
      return;
    }

    next();
  };
}
