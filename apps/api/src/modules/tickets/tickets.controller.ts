import { Controller, Get, Post, Patch, Body, Param, UseGuards, Request } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { SupportTicketsService } from './tickets.service';
import { CreateTicketDto, UpdateTicketDto } from './dto/create-ticket.dto';

@Controller('tickets')
@UseGuards(JwtAuthGuard, RolesGuard)
export class SupportTicketsController {
  constructor(private ticketsService: SupportTicketsService) {}

  @Post()
  async createTicket(@Request() req: any, @Body() dto: CreateTicketDto) {
    return this.ticketsService.createTicket(req.user.id, dto);
  }

  @Get('my-tickets')
  async getMyTickets(@Request() req: any) {
    return this.ticketsService.getUserTickets(req.user.id);
  }

  @Get('admin/all')
  @Roles('ADMIN', 'SUPER_ADMIN', 'OPERATIONS', 'SUPPORT')
  async getAllTickets() {
    return this.ticketsService.getAllTickets();
  }

  @Get(':id')
  async getTicketById(@Request() req: any, @Param('id') id: string) {
    const isAdmin = ['ADMIN', 'SUPER_ADMIN', 'OPERATIONS', 'SUPPORT'].includes(req.user.role);
    return this.ticketsService.getTicketById(id, req.user.id, isAdmin);
  }

  @Patch(':id')
  async updateTicket(@Request() req: any, @Param('id') id: string, @Body() dto: UpdateTicketDto) {
    const isAdmin = ['ADMIN', 'SUPER_ADMIN', 'OPERATIONS', 'SUPPORT'].includes(req.user.role);
    return this.ticketsService.updateTicket(id, req.user.id, isAdmin, dto);
  }
}
