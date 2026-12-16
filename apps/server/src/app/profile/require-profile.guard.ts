import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { ProfileGateService } from './profile-gate.service';
import type { SessionRequest } from './profile-gate.types';

// Runs after the session check, so a missing session has already had a 401.
@Injectable()
export class RequireProfileGuard implements CanActivate {
  constructor(private readonly profileGateService: ProfileGateService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<SessionRequest>();

    const userId = request.session?.user?.id;

    if (!userId || !(await this.profileGateService.existsForUser(userId))) {
      throw new ForbiddenException('Profile required');
    }

    return true;
  }
}
