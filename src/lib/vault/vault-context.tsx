"use client";

import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  type ReactNode,
} from "react";
import type { SpaceIdentity } from "../crypto/types";
import { generateSpaceIdentity } from "../crypto/keys";
import { exportEncryptedBackup, restoreEncryptedBackup } from "../crypto/backup";
import {
  getVaultMeta,
  getAllStoredSpaces,
  saveSpaceIdentity,
  loadSpaceCredentials,
  deleteStoredSpace,
  setActiveSpaceId,
} from "./indexeddb";

export type VaultStatus = "loading" | "uninitialized" | "locked" | "unlocked";

interface VaultContextType {
  status: VaultStatus;
  spaces: SpaceIdentity[];
  activeSpace: SpaceIdentity | null;
  hasPassphrase: boolean;
  error: string | null;
  createSpace: (
    displayName: string,
    handle: string,
    passphrase?: string
  ) => Promise<SpaceIdentity>;
  refreshVault: (knownPassphrase?: string) => Promise<void>;
  unlockVault: (passphrase?: string) => Promise<boolean>;
  lockVault: () => void;
  switchSpace: (spaceId: string) => Promise<void>;
  exportBackup: (passphrase: string) => Promise<string>;
  restoreBackup: (
    backupJson: string,
    passphrase: string,
    setAsActive?: boolean
  ) => Promise<SpaceIdentity[]>;
  deleteSpace: (spaceId: string) => Promise<void>;
  clearError: () => void;
}

const VaultContext = createContext<VaultContextType | null>(null);

export function VaultProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<VaultStatus>("loading");
  const [spaces, setSpaces] = useState<SpaceIdentity[]>([]);
  const [activeSpace, setActiveSpace] = useState<SpaceIdentity | null>(null);
  const [hasPassphrase, setHasPassphrase] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // In-memory cache of passphrase while unlocked
  const [cachedPassphrase, setCachedPassphrase] = useState<string | undefined>(undefined);

  const refreshVault = useCallback(async (knownPassphrase?: string) => {
    try {
      const meta = await getVaultMeta();
      if (!meta) {
        setStatus("uninitialized");
        setSpaces([]);
        setActiveSpace(null);
        setHasPassphrase(false);
        return;
      }

      setHasPassphrase(meta.hasPassphrase);
      const storedSpaces = await getAllStoredSpaces();
      if (storedSpaces.length === 0) {
        setStatus("uninitialized");
        setSpaces([]);
        setActiveSpace(null);
        return;
      }

      // If passphrase is required and not provided/cached, vault is locked
      const currentPass = knownPassphrase ?? cachedPassphrase;
      if (knownPassphrase) {
        setCachedPassphrase(knownPassphrase);
      }
      if (meta.hasPassphrase && !currentPass) {
        // Vault is locked: load public space representation only
        const lockedList: SpaceIdentity[] = storedSpaces.map((s) => ({
          spaceId: s.spaceId,
          handle: s.handle,
          displayName: s.displayName,
          createdAt: s.createdAt,
          theme: s.theme,
          signing: { publicKey: s.publicSigningKey, privateKey: "" },
          encryption: { publicKey: s.publicEncryptionKey, privateKey: "" },
        }));
        setSpaces(lockedList);
        const active = lockedList.find((s) => s.spaceId === meta.activeSpaceId) || lockedList[0];
        setActiveSpace(active || null);
        setStatus("locked");
        return;
      }

      // Vault is unlocked (or unencrypted): load full identities with private keys
      const unlockedList: SpaceIdentity[] = [];
      for (const s of storedSpaces) {
        try {
          const creds = await loadSpaceCredentials(s.spaceId, currentPass);
          unlockedList.push({
            spaceId: s.spaceId,
            handle: s.handle,
            displayName: s.displayName,
            createdAt: s.createdAt,
            theme: s.theme,
            signing: {
              publicKey: s.publicSigningKey,
              privateKey: creds.signingPrivateKey,
            },
            encryption: {
              publicKey: s.publicEncryptionKey,
              privateKey: creds.encryptionPrivateKey,
            },
          });
        } catch (spaceErr) {
          if (meta.hasPassphrase) {
            // If vault has passphrase and decryption failed, vault is locked
            setStatus("locked");
            return;
          } else {
            // Unencrypted local space failed credentials (orphan or corrupted record)
            console.warn(`Skipping invalid space credential for ${s.spaceId}:`, spaceErr);
          }
        }
      }

      setSpaces(unlockedList);
      const active =
        unlockedList.find((s) => s.spaceId === meta.activeSpaceId) || unlockedList[0];
      setActiveSpace(active || null);
      setStatus(unlockedList.length > 0 ? "unlocked" : "uninitialized");
    } catch (err: unknown) {
      console.error("Vault initialization error:", err);
      setError(err instanceof Error ? err.message : "Failed to load identity vault");
      setStatus("uninitialized");
    }
  }, [cachedPassphrase]);

  useEffect(() => {
    refreshVault();
  }, [refreshVault]);

  const unlockVault = useCallback(
    async (passphrase?: string): Promise<boolean> => {
      setError(null);
      try {
        const storedSpaces = await getAllStoredSpaces();
        if (storedSpaces.length === 0) return false;

        const targetSpace = activeSpace?.spaceId
          ? storedSpaces.find((s) => s.spaceId === activeSpace.spaceId) || storedSpaces[0]
          : storedSpaces[0];

        const creds = await loadSpaceCredentials(targetSpace.spaceId, passphrase);
        if (creds) {
          setCachedPassphrase(passphrase);
          await refreshVault(passphrase);
          return true;
        }
        return false;
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : "Incorrect passphrase";
        setError(msg);
        return false;
      }
    },
    [activeSpace, refreshVault]
  );

  const lockVault = useCallback(() => {
    setCachedPassphrase(undefined);
    setStatus("locked");
    // Clear private keys from memory
    setSpaces((prev) =>
      prev.map((s) => ({
        ...s,
        signing: { ...s.signing, privateKey: "" },
        encryption: { ...s.encryption, privateKey: "" },
      }))
    );
    if (activeSpace) {
      setActiveSpace({
        ...activeSpace,
        signing: { ...activeSpace.signing, privateKey: "" },
        encryption: { ...activeSpace.encryption, privateKey: "" },
      });
    }
  }, [activeSpace]);

  const createSpace = useCallback(
    async (
      displayName: string,
      handle: string,
      passphrase?: string
    ): Promise<SpaceIdentity> => {
      setError(null);
      const identity = generateSpaceIdentity(handle, displayName);
      const pass = passphrase || cachedPassphrase;
      await saveSpaceIdentity(identity, pass);
      if (pass) {
        setCachedPassphrase(pass);
      }
      await refreshVault(pass);
      return identity;
    },
    [cachedPassphrase, refreshVault]
  );

  const switchSpace = useCallback(
    async (spaceId: string) => {
      await setActiveSpaceId(spaceId);
      setSpaces((currentSpaces) => {
        const target = currentSpaces.find((s) => s.spaceId === spaceId);
        if (target) {
          setActiveSpace(target);
        }
        return currentSpaces;
      });
    },
    []
  );

  const exportBackup = useCallback(
    async (passphrase: string): Promise<string> => {
      if (status !== "unlocked") {
        throw new Error("Vault must be unlocked to export an encrypted backup");
      }
      if (spaces.length === 0) {
        throw new Error("No spaces to export");
      }
      return exportEncryptedBackup(spaces, passphrase);
    },
    [status, spaces]
  );

  const restoreBackup = useCallback(
    async (
      backupJson: string,
      passphrase: string,
      setAsActive = true
    ): Promise<SpaceIdentity[]> => {
      setError(null);
      const restoredIdentities = restoreEncryptedBackup(backupJson, passphrase);
      for (const identity of restoredIdentities) {
        await saveSpaceIdentity(identity);
      }
      if (setAsActive && restoredIdentities.length > 0) {
        await setActiveSpaceId(restoredIdentities[0].spaceId);
      }
      await refreshVault();
      return restoredIdentities;
    },
    [refreshVault]
  );

  const deleteSpace = useCallback(
    async (spaceId: string) => {
      await deleteStoredSpace(spaceId);
      await refreshVault(cachedPassphrase);
    },
    [cachedPassphrase, refreshVault]
  );

  const clearError = useCallback(() => setError(null), []);

  return (
    <VaultContext.Provider
      value={{
        status,
        spaces,
        activeSpace,
        hasPassphrase,
        error,
        createSpace,
        refreshVault,
        unlockVault,
        lockVault,
        switchSpace,
        exportBackup,
        restoreBackup,
        deleteSpace,
        clearError,
      }}
    >
      {children}
    </VaultContext.Provider>
  );
}

export function useVault() {
  const context = useContext(VaultContext);
  if (!context) {
    throw new Error("useVault must be used within a VaultProvider");
  }
  return context;
}
