import React from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { UserPlus, X } from 'lucide-react';

function SharedUsers({ sharedUsers, onAddUser, onRemoveUser }) {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold">Share with Others</h3>
        <Button type="button" size="sm" variant="outline" onClick={onAddUser}>
          <UserPlus className="mr-2 h-4 w-4" />
          Add User
        </Button>
      </div>
      {sharedUsers.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {sharedUsers.map(email => (
            <Badge key={email} variant="secondary" className="flex items-center gap-1 pr-1 pl-2.5 h-7">
              {email}
              <button
                type="button"
                onClick={() => onRemoveUser(email)}
                className="ml-1 rounded-full hover:bg-muted p-0.5"
              >
                <X className="h-3 w-3" />
              </button>
            </Badge>
          ))}
        </div>
      )}
    </div>
  );
}

export default SharedUsers;