<?php

namespace App\Policies;

use App\Models\Ticket;
use App\Models\User;

class TicketPolicy
{
    /**
     * Admins and agents can see all tickets; users only their own.
     */
    public function view(User $user, Ticket $ticket): bool
    {
        if ($user->isAgent()) return true;
        return $ticket->user_id === $user->id;
    }

    /**
     * Agents and admins can update any ticket; users cannot.
     */
    public function update(User $user, Ticket $ticket): bool
    {
        return $user->isAgent();
    }

    /**
     * Only admins can delete tickets.
     */
    public function delete(User $user, Ticket $ticket): bool
    {
        return $user->isAdmin();
    }

    /**
     * Only agents/admins can assign tickets.
     */
    public function assign(User $user, Ticket $ticket): bool
    {
        return $user->isAgent();
    }

    /**
     * Ticket owner and any agent can post messages/attachments.
     */
    public function addMessage(User $user, Ticket $ticket): bool
    {
        if ($user->isAgent()) return true;
        return $ticket->user_id === $user->id;
    }
}
