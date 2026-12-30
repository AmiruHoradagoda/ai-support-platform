import { ForbiddenException } from '@nestjs/common';
import { TicketAccessService } from './ticket-access.service';
import { ROLES } from '../auth/types/role';
import type { Role } from '../auth/types/role';
import type { AuthenticatedUser } from '../auth/types/authenticated-user';

describe('TicketAccessService', () => {
  const service = new TicketAccessService();

  function createUser(role: Role): AuthenticatedUser {
    return {
      id: 'user-1',
      name: 'Test User',
      email: 'test@example.invalid',
      role,
      active: true,
    };
  }

  describe('buildReadScope', () => {
    it('should restrict customers to their own tickets', () => {
      const user = createUser(ROLES.CUSTOMER);

      const result = service.buildReadScope(user);

      expect(result).toEqual({
        customerId: user.id,
      });
    });

    it.each([ROLES.AGENT, ROLES.ADMIN])(
      'should allow %s to read all tickets',
      (role) => {
        const user = createUser(role);

        expect(service.buildReadScope(user)).toEqual({});
      },
    );

    it('should reject unknown roles', () => {
      const user = createUser('UNKNOWN' as Role);

      expect(() => service.buildReadScope(user)).toThrow(ForbiddenException);
    });
  });

  describe('buildManagementScope', () => {
    it('should restrict agents to assigned tickets', () => {
      const user = createUser(ROLES.AGENT);

      expect(service.buildManagementScope(user)).toEqual({
        assignedAgentId: user.id,
      });
    });

    it('should allow admins to manage all tickets', () => {
      const user = createUser(ROLES.ADMIN);

      expect(service.buildManagementScope(user)).toEqual({});
    });

    it.each([ROLES.CUSTOMER, 'UNKNOWN' as Role])(
      'should reject management access for %s',
      (role) => {
        const user = createUser(role);

        expect(() => service.buildManagementScope(user)).toThrow(
          ForbiddenException,
        );
      },
    );
  });

  describe('buildConversationScope', () => {
    it('should restrict customers to their own conversations', () => {
      const user = createUser(ROLES.CUSTOMER);

      expect(service.buildConversationScope(user)).toEqual({
        customerId: user.id,
      });
    });

    it('should restrict agents to assigned conversations', () => {
      const user = createUser(ROLES.AGENT);

      expect(service.buildConversationScope(user)).toEqual({
        assignedAgentId: user.id,
      });
    });

    it('should allow admins to access all conversations', () => {
      const user = createUser(ROLES.ADMIN);

      expect(service.buildConversationScope(user)).toEqual({});
    });

    it('should reject unknown roles', () => {
      const user = createUser('UNKNOWN' as Role);

      expect(() => service.buildConversationScope(user)).toThrow(
        ForbiddenException,
      );
    });
  });
});
