import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { resolveActiveNameColorStyle } from '../../lib/verifiedNameColors';

interface StyledUserNameProps {
  userId?: string | null;
  name?: string | null;
  nameColorId?: string | null;
  className?: string;
  onColoredSurface?: boolean;
}

export const StyledUserName: React.FC<StyledUserNameProps> = ({
  userId,
  name,
  nameColorId,
  className = '',
  onColoredSurface = false,
}) => {
  const { allUsers, userProfile, isUserGoldVerified } = useAuth();

  const resolvedUser = userId
    ? (userProfile?.userId === userId ? userProfile : allUsers.find((u) => u.userId === userId))
    : undefined;

  const isVerified = userId ? isUserGoldVerified(userId) : false;
  const effectiveColorId = nameColorId ?? resolvedUser?.verifiedNameColor;
  const style = resolveActiveNameColorStyle(effectiveColorId, isVerified, {
    onColoredSurface,
  });

  return (
    <span className={className} style={style}>
      {name ?? resolvedUser?.displayName ?? ''}
    </span>
  );
};
