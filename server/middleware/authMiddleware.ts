import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { storage } from '../storage';
import { db } from '../db';
import { userRoles, roles, rolePermissions, permissions, zoneAdminPermissions } from '@shared/schema';
import { eq } from 'drizzle-orm';

if (!process.env.JWT_SECRET) {
  throw new Error('JWT_SECRET environment variable is required. Please set it in your Replit Secrets.');
}

const JWT_SECRET = process.env.JWT_SECRET;
const JWT_EXPIRES_IN = '7d';

export interface UserPermission {
  id: string;
  name: string;
  resource: string;
  action: string;
}

export interface UserRole {
  id: string;
  name: string;
  description: string;
}

export interface AuthRequest extends Request {
  user?: {
    id: string;
    email: string;
    role: string;
    emailVerified: boolean;
    inactivityTimeout?: number | null;
    roles: UserRole[];
    permissions: UserPermission[];
  };
}

export interface TokenPayload {
  userId: string;
  email: string;
  role: string;
}

export function generateToken(payload: TokenPayload): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
}

export function verifyToken(token: string): TokenPayload {
  try {
    return jwt.verify(token, JWT_SECRET) as TokenPayload;
  } catch (error) {
    throw new Error('Invalid or expired token');
  }
}

async function getUserRolesAndPermissions(userId: string): Promise<{
  roles: UserRole[];
  permissions: UserPermission[];
}> {
  const userRoleRecords = await db
    .select({
      roleId: userRoles.roleId,
      roleName: roles.name,
      roleDescription: roles.description,
    })
    .from(userRoles)
    .innerJoin(roles, eq(userRoles.roleId, roles.id))
    .where(eq(userRoles.userId, userId));

  const userRolesList: UserRole[] = userRoleRecords.map(r => ({
    id: r.roleId,
    name: r.roleName,
    description: r.roleDescription,
  }));

  const permissionsSet = new Map<string, UserPermission>();

  if (userRoleRecords.length > 0) {
    const roleIds = userRoleRecords.map(r => r.roleId);
    
    const { inArray } = await import('drizzle-orm');
    
    const rolePerms = await db
      .select({
        permissionId: permissions.id,
        permissionName: permissions.name,
        permissionResource: permissions.resource,
        permissionAction: permissions.action,
      })
      .from(rolePermissions)
      .innerJoin(permissions, eq(rolePermissions.permissionId, permissions.id))
      .where(inArray(rolePermissions.roleId, roleIds));

    for (const perm of rolePerms) {
      permissionsSet.set(perm.permissionId, {
        id: perm.permissionId,
        name: perm.permissionName,
        resource: perm.permissionResource,
        action: perm.permissionAction,
      });
    }
  }

  const zoneAdminPerms = await db
    .select({
      permissionId: permissions.id,
      permissionName: permissions.name,
      permissionResource: permissions.resource,
      permissionAction: permissions.action,
      isGranted: zoneAdminPermissions.isGranted,
    })
    .from(zoneAdminPermissions)
    .innerJoin(permissions, eq(zoneAdminPermissions.permissionId, permissions.id))
    .where(eq(zoneAdminPermissions.userId, userId));

  for (const perm of zoneAdminPerms) {
    if (perm.isGranted) {
      permissionsSet.set(perm.permissionId, {
        id: perm.permissionId,
        name: perm.permissionName,
        resource: perm.permissionResource,
        action: perm.permissionAction,
      });
    } else {
      permissionsSet.delete(perm.permissionId);
    }
  }

  return {
    roles: userRolesList,
    permissions: Array.from(permissionsSet.values()),
  };
}

export async function authenticateUser(
  req: AuthRequest,
  res: Response,
  next: NextFunction
) {
  try {
    let token = req.cookies?.auth_token;
    
    if (!token) {
      const authHeader = req.headers.authorization;
      if (authHeader && authHeader.startsWith('Bearer ')) {
        token = authHeader.substring(7);
      }
    }
    
    if (!token) {
      return res.status(401).json({ 
        error: 'No se proporcionó token de autenticación' 
      });
    }

    const payload = verifyToken(token);

    const activeSession = await storage.getActiveSession(token);
    if (!activeSession || !activeSession.isValid) {
      return res.status(401).json({ 
        error: 'Sesión inválida o revocada',
        sessionInvalidated: true
      });
    }

    const user = await storage.getUser(payload.userId);
    
    if (!user) {
      return res.status(401).json({ 
        error: 'Usuario no encontrado' 
      });
    }

    const { roles: userRolesList, permissions: userPermissionsList } = await getUserRolesAndPermissions(user.id);

    req.user = {
      id: user.id,
      email: user.email,
      role: user.role,
      emailVerified: user.emailVerified,
      inactivityTimeout: user.inactivityTimeout,
      roles: userRolesList,
      permissions: userPermissionsList,
    };

    await storage.updateSessionActivity(token);

    next();
  } catch (error) {
    return res.status(401).json({ 
      error: 'Token inválido o expirado' 
    });
  }
}

export async function requireEmailVerification(
  req: AuthRequest,
  res: Response,
  next: NextFunction
) {
  if (!req.user) {
    return res.status(401).json({ 
      error: 'Usuario no autenticado' 
    });
  }

  if (!req.user.emailVerified) {
    return res.status(403).json({ 
      error: 'Debes verificar tu email antes de realizar esta acción',
      requiresVerification: true
    });
  }

  next();
}

export function requireRole(requiredRoles: string[]) {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ 
        error: 'Usuario no autenticado' 
      });
    }

    const hasRequiredRole = req.user.roles.some(userRole => 
      requiredRoles.includes(userRole.name)
    );

    if (!hasRequiredRole) {
      return res.status(403).json({ 
        error: 'No tienes permisos para realizar esta acción',
        requiredRoles,
        userRoles: req.user.roles.map(r => r.name),
      });
    }

    next();
  };
}

export async function optionalAuth(
  req: AuthRequest,
  res: Response,
  next: NextFunction
) {
  let token = req.cookies?.auth_token;
  
  if (!token) {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.substring(7);
    }
  }
  
  if (!token) {
    return next();
  }

  try {
    const payload = verifyToken(token);

    const user = await storage.getUser(payload.userId);
    if (user) {
      const { roles: userRolesList, permissions: userPermissionsList } = await getUserRolesAndPermissions(user.id);
      
      req.user = {
        id: user.id,
        email: user.email,
        role: user.role,
        emailVerified: user.emailVerified,
        inactivityTimeout: user.inactivityTimeout,
        roles: userRolesList,
        permissions: userPermissionsList,
      };
    }
    next();
  } catch (error) {
    next();
  }
}

export function requirePermission(requiredPermission: string) {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ 
        error: 'Usuario no autenticado' 
      });
    }

    const hasPermission = req.user.permissions.some(
      perm => perm.name === requiredPermission
    );

    if (!hasPermission) {
      return res.status(403).json({ 
        error: 'No tienes permisos para realizar esta acción',
        requiredPermission,
      });
    }

    next();
  };
}

export function requireAnyPermission(requiredPermissions: string[]) {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ 
        error: 'Usuario no autenticado' 
      });
    }

    const hasAnyPermission = requiredPermissions.some(requiredPerm =>
      req.user!.permissions.some(perm => perm.name === requiredPerm)
    );

    if (!hasAnyPermission) {
      return res.status(403).json({ 
        error: 'No tienes permisos para realizar esta acción',
        requiredPermissions,
      });
    }

    next();
  };
}

export function requireAllPermissions(requiredPermissions: string[]) {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ 
        error: 'Usuario no autenticado' 
      });
    }

    const hasAllPermissions = requiredPermissions.every(requiredPerm =>
      req.user!.permissions.some(perm => perm.name === requiredPerm)
    );

    if (!hasAllPermissions) {
      const missingPermissions = requiredPermissions.filter(requiredPerm =>
        !req.user!.permissions.some(perm => perm.name === requiredPerm)
      );
      
      return res.status(403).json({ 
        error: 'No tienes todos los permisos requeridos para realizar esta acción',
        missingPermissions,
      });
    }

    next();
  };
}

export function hasPermission(user: AuthRequest['user'], permissionName: string): boolean {
  if (!user) return false;
  return user.permissions.some(perm => perm.name === permissionName);
}

export function hasRole(user: AuthRequest['user'], roleName: string): boolean {
  if (!user) return false;
  return user.roles.some(role => role.name === roleName);
}
