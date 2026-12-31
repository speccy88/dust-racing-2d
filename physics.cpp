// SPDX-License-Identifier: GPL-3.0-or-later
// Uses parts of Dust Racing 2D car.cpp, tire.cpp and ai.cpp.
// Copyright (C) 2014–2015 Jussi Lind <jussi.lind@iki.fi>
// https://github.com/juzzlin/DustRacing2D/tree/d36b50638685e871c688d421569ccc5384c239a6/src/game
// 2026-12-23: Adapted to a freestanding WebAssembly module. Brush tire forces,
// drive and steering now use browser world units, a fixed 60 Hz update,
// continuous inputs, screen-space clockwise headings and a bicycle yaw model.
// No Qt or MCWorld runtime is needed. See COPYING.txt for license and warranty.

#include "gearbox.hpp"

static float absf(float x) { return __builtin_fabsf(x); }
static float clamp(float x, float max) { return x > max ? max : (x < -max ? -max : x); }
static float minf(float x, float y) { return x < y ? x : y; }

// From AI::steerControl. Preserve the difference term and angular dead zone.
// The original uses clockwise-negative degrees. Here the sign is inverted.
extern "C" float aiSteer(float deltaRadians, float lastDiff) {
    float diff = deltaRadians * 57.2957795f;
    while (diff > 180) diff -= 360;
    while (diff < -180) diff += 360;
    float control = diff * 0.025f + (diff - lastDiff) * 0.025f;
    const float maxControl = 1.5f;
    control = control < 0 ? -control : control;
    control = control > maxControl ? maxControl : control;
    const float maxDelta = 3.0f;
    if (diff < -maxDelta) return -control;
    if (diff > maxDelta) return control;
    return 0;
}

// Drive force follows Car::accelerate: traction-limited at low speed,
// power-limited at high speed and with the original reverse speed limit.
static float accelerate(float velocity, bool deccelerate, bool offTrack) {
    const float traction = offTrack ? 117.0f : 174.0f;
    const float maxForce = traction; // unit mass
    const float power = 47900.0f;
    float currentForce = maxForce;
    if (velocity > 0.001f) {
        currentForce = power / velocity;
        if (currentForce > maxForce) currentForce = maxForce;
    }
    if (deccelerate) {
        if (velocity * 0.442f < 25) return -currentForce * 0.5f;
        return 0;
    }
    return currentForce;
}

// Tire::onStepTime projected onto the local lateral axis. Collapsing each
// pair of tires to its axle permits scalar projection and no MCObject tree.
// Unit mass and a fixed scale translate the upstream acceleration clamp.
static float tire(float vNormal, float norm, float friction, bool offTrack, float spinCoeff) {
    float v = vNormal * minf(1.f, 0.999f / norm);
    float impulse = v * (offTrack ? 0.8f * friction : friction) * spinCoeff * 1900.f;
    return clamp(impulse, 7.f * 100.f);
}

struct Frame {
    float x, y, angle, vx, vy, tireAngle, gear, stopCounter, speed, slip;
};
static Frame frame;
extern "C" Frame *state() { return &frame; }
extern "C" void update(float steer, float gas, float brake, int offTrack, float dt,
                       float dx, float dy) {
    Frame &s = frame;
    float forward = dx*s.vx + dy*s.vy;
    float lateral = -dy*s.vx + dx*s.vy;
    float velocity = __builtin_sqrtf(forward*forward + lateral*lateral);
    Gearbox gearbox;
    using Gear = Gearbox::Gear;
    gearbox.m_gear = static_cast<Gear>(int(s.gear));
    gearbox.m_stopCounter = int(s.stopCounter);
    gearbox.setAcceleratorEnabled(gas > 0.f);
    gearbox.setBrakeEnabled(brake > 0.f);
    // Release the reverse clutch on a direct transition from brake to gas.
    if (gas > 0 && gearbox.gear() == Gear::Reverse) gearbox.m_gear = Gear::Neutral;
    gearbox.update(static_cast<int>(velocity * .442f));
    const bool reverse = gearbox.gear() == Gear::Reverse;
    const bool braking = brake > 0 && !reverse;
    const bool driving = gearbox.gear() == Gear::Forward && !braking;
    s.gear = static_cast<int>(gearbox.gear());
    s.stopCounter = gearbox.m_stopCounter;

    // From Car::steer. Preserve the low-pass coefficient for touch input.
    const float maxAngle = 15.f * clamp(steer, 1.f);
    s.tireAngle = steer == 0 ? 0 : s.tireAngle + (maxAngle - s.tireAngle) * 0.15f;
    // Front/rear friction and rear-wheel spin adapted from Car::createTires
    // and Car::doTireSpinEffect. Low speed regularization avoids chatter.
    float spinCoeff = 1.f;
    const float maxSpinVelocity = 99.f;
    if (driving && velocity > 2.2f && velocity < maxSpinVelocity) {
        const float ratio = velocity / maxSpinVelocity;
        spinCoeff = 0.025f + 0.975f * ratio * ratio;
    }
    const float norm = velocity < 110.f ? 110.f : velocity;
    const float grip = tire(lateral, norm, .85f, offTrack, 1.f)
                     + tire(lateral, norm, .95f, offTrack, spinCoeff);
    lateral -= clamp(2.f * grip * dt, absf(lateral));
    float drag = 11.f + 0.000544f * velocity * velocity;
    if (offTrack) drag += 0.0037f * velocity * velocity + .12f * velocity;
    if (braking) drag += (offTrack ? 255.f : 350.f) * brake;
    forward -= clamp(forward, drag * dt);
    if (reverse || driving) {
        forward += accelerate(velocity, reverse, offTrack) * (reverse ? brake : gas) * dt;
    }
    // Integrate the force in the previous body frame. Turning therefore
    // produces lateral slip instead of rotating the velocity instantaneously.
    s.vx = dx*forward - dy*lateral;
    s.vy = dy*forward + dx*lateral;
    s.x += s.vx*dt;
    s.y += s.vy*dt;
    s.angle += (s.tireAngle / 15.f) * clamp(forward / 80.f, 3.8f) * dt;
    s.speed = forward;
    s.slip = lateral;
}
