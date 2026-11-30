export enum Role{
    ADMIN = 'ADMIN',
    MANAGER = 'MANAGER',
    USER = 'USER',
    GUEST = 'GUEST'
}

export interface User {
    id: string;
    name: string;
    email: string;
    role: Role;
    teamId?: string;
    team?: string;
    createdAt: Date;
    updatedAt: Date;
}

export interface Team {
    id: string;
    name: string;
    description?: string;
    createdAt: Date;
    updatedAt: Date;
    members: User[];
}